import {
  createFavourite,
  createGroceryItem,
  createMeal,
  deleteFavourite,
  deleteGroceryItem,
} from './api';
import { getSupabaseSession } from './auth';
import {
  getPendingFavourites,
  getPendingGroceryItems,
  markFavouriteSynced,
  markGrocerySynced,
  migrateGuestDataToUser,
  getMeals,
  type PendingFavourite,
  type PendingGroceryItem,
} from './sqlite';

export type SyncResult = {
  synced: number;
  failed: number;
  migrated: number;
  online: boolean;
};

async function isOnline(): Promise<boolean> {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!apiUrl) {
    return false;
  }

  try {
    const timeout = new Promise<Response>((_resolve, reject) => {
      setTimeout(() => reject(new Error('timeout')), 2500);
    });
    const response = await Promise.race([
      fetch(`${apiUrl.replace(/\/$/, '')}/health`, {
        cache: 'no-store',
      }),
      timeout,
    ]);
    return response.ok;
  } catch {
    return false;
  }
}

async function syncFavourite(
  favourite: PendingFavourite,
  accessToken: string,
): Promise<void> {
  if (favourite.deleted_at) {
    await deleteFavourite(favourite.id, accessToken);
  } else {
    if (!favourite.remote_meal_id) {
      throw new Error('Meal has no remote UUID.');
    }
    await createFavourite(
      favourite.remote_meal_id,
      accessToken,
      favourite.id,
    );
  }
  await markFavouriteSynced(favourite.id);
}

async function syncGrocery(
  item: PendingGroceryItem,
  accessToken: string,
): Promise<void> {
  if (item.deleted_at) {
    await deleteGroceryItem(item.id, accessToken);
  } else {
    const payload = {
      name: item.name,
      meal_id: item.remote_meal_id,
      quantity: item.quantity,
      unit: item.unit,
      category: item.category,
      is_checked: item.is_checked === 1,
    };
    await createGroceryItem(payload, accessToken, item.id);
  }
  await markGrocerySynced(item.id);
}

export async function syncPendingData(): Promise<SyncResult> {
  const online = await isOnline();
  if (!online) {
    return { synced: 0, failed: 0, migrated: 0, online: false };
  }

  const session = await getSupabaseSession();
  if (!session?.user || !session.access_token) {
    return { synced: 0, failed: 0, migrated: 0, online: true };
  }

  const migrated = await migrateGuestDataToUser(session.user.id);
  let synced = 0;
  let failed = 0;

  const meals = await getMeals();
  for (const meal of meals) {
    if (!meal.remote_id) {
      continue;
    }
    try {
      await createMeal(
        {
          name: meal.name,
          description: meal.description,
          meal_type: meal.meal_type,
          ingredients: meal.ingredients
            .split(',')
            .map((ingredient) => ingredient.trim())
            .filter(Boolean)
            .map((name) => ({ name })),
          preparation_notes: meal.cooking_tip,
        },
        session.access_token,
        meal.remote_id,
      );
    } catch {
      failed += 1;
    }
  }

  const favourites = await getPendingFavourites(session.user.id);
  for (const favourite of favourites) {
    try {
      await syncFavourite(favourite, session.access_token);
      synced += 1;
    } catch {
      failed += 1;
    }
  }

  const groceryItems = await getPendingGroceryItems(session.user.id);
  for (const item of groceryItems) {
    try {
      await syncGrocery(item, session.access_token);
      synced += 1;
    } catch {
      failed += 1;
    }
  }

  return {
    synced,
    failed,
    migrated:
      migrated.favouritesMigrated + migrated.groceriesMigrated,
    online: true,
  };
}
