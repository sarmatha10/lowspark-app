import * as SQLite from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type SaltLevel = 'low' | 'very low';
export type DietType = 'vegetarian' | 'non-vegetarian';

export type Meal = {
  id: number;
  remote_id: string;
  name: string;
  description: string;
  meal_type: MealType;
  cooking_tip: string;
  salt_level: SaltLevel;
  time_minutes: number;
  meal_time: string;
  diet_type: DietType;
  ingredients: string;
  cooking_steps: string;
};

export type MealVerification = {
  total: number;
  breakfast: number;
  lunch: number;
  dinner: number;
  snack: number;
  valid: boolean;
};

export type GroceryItem = {
  id: string;
  user_id: string;
  meal_id: number | null;
  name: string;
  quantity: number;
  unit: string | null;
  category: string | null;
  is_checked: number;
  sync_status: 'pending' | 'synced';
};

export const sampleMeals: (Omit<Meal, 'id' | 'remote_id' | 'ingredients' | 'cooking_steps'> & {
  ingredients?: string;
  cooking_steps?: string;
})[] = [
  { name: 'Banana Cinnamon Oats', description: 'Creamy oats with banana and cinnamon.', meal_type: 'breakfast', cooking_tip: 'Cook oats in low-fat milk and skip added salt.', salt_level: 'very low', time_minutes: 10, meal_time: '07:30', diet_type: 'vegetarian' },
  { name: 'Apple Walnut Porridge', description: 'Warm porridge with apple and walnuts.', meal_type: 'breakfast', cooking_tip: 'Toast walnuts dry and sweeten with chopped apple.', salt_level: 'low', time_minutes: 12, meal_time: '08:00', diet_type: 'vegetarian' },
  { name: 'Spinach Egg Toast', description: 'Soft eggs and spinach on whole-grain toast.', meal_type: 'breakfast', cooking_tip: 'Poach or scramble eggs without salt.', salt_level: 'low', time_minutes: 15, meal_time: '08:30', diet_type: 'vegetarian' },
  { name: 'Berry Yogurt Bowl', description: 'Plain yogurt with berries and oats.', meal_type: 'breakfast', cooking_tip: 'Choose unsalted oats and unsweetened yogurt.', salt_level: 'very low', time_minutes: 5, meal_time: '09:00', diet_type: 'vegetarian' },
  { name: 'Garden Lentil Soup', description: 'A soft lentil soup with garden vegetables.', meal_type: 'lunch', cooking_tip: 'Use no-salt stock and herbs for flavour.', salt_level: 'very low', time_minutes: 30, meal_time: '12:30', diet_type: 'vegetarian' },
  { name: 'Chicken Avocado Wrap', description: 'Lean chicken, avocado, and greens in a soft wrap.', meal_type: 'lunch', cooking_tip: 'Use a low-sodium wrap and rinse any canned food.', salt_level: 'low', time_minutes: 15, meal_time: '13:00', diet_type: 'non-vegetarian' },
  { name: 'Tomato Chickpea Salad', description: 'Chickpeas, tomato, cucumber, and herbs.', meal_type: 'lunch', cooking_tip: 'Drain and rinse chickpeas, then add lemon juice.', salt_level: 'low', time_minutes: 12, meal_time: '13:30', diet_type: 'vegetarian' },
  { name: 'Sweet Potato Quinoa Bowl', description: 'Roasted sweet potato and quinoa with greens.', meal_type: 'lunch', cooking_tip: 'Season with paprika, pepper, and lemon instead of salt.', salt_level: 'very low', time_minutes: 25, meal_time: '14:00', diet_type: 'vegetarian' },
  { name: 'Herb Baked Chicken', description: 'Chicken with lemon, herbs, and tender vegetables.', meal_type: 'dinner', cooking_tip: 'Marinate with lemon juice and dried herbs, not seasoning blends.', salt_level: 'low', time_minutes: 35, meal_time: '18:00', diet_type: 'non-vegetarian' },
  { name: 'Mild Salmon and Greens', description: 'Baked salmon with broccoli and green beans.', meal_type: 'dinner', cooking_tip: 'Use fresh salmon and steam vegetables plainly.', salt_level: 'low', time_minutes: 25, meal_time: '18:30', diet_type: 'non-vegetarian' },
  { name: 'Vegetable Rice Pilaf', description: 'Brown rice with peas, carrots, and herbs.', meal_type: 'dinner', cooking_tip: 'Cook with water and garlic; avoid bouillon cubes.', salt_level: 'very low', time_minutes: 40, meal_time: '19:00', diet_type: 'vegetarian' },
  { name: 'Turkey Courgette Traybake', description: 'Lean turkey and courgette roasted with tomatoes.', meal_type: 'dinner', cooking_tip: 'Choose plain turkey and add extra herbs for flavour.', salt_level: 'low', time_minutes: 30, meal_time: '19:30', diet_type: 'non-vegetarian' },
  { name: 'Pear and Almond Bites', description: 'Soft pear slices with unsalted almonds.', meal_type: 'snack', cooking_tip: 'Serve unsalted almonds in a small portion.', salt_level: 'very low', time_minutes: 5, meal_time: '10:30', diet_type: 'vegetarian' },
  { name: 'Banana Oat Muffin', description: 'A small banana oat muffin with no added salt.', meal_type: 'snack', cooking_tip: 'Bake with ripe banana and a pinch of cinnamon.', salt_level: 'very low', time_minutes: 25, meal_time: '15:30', diet_type: 'vegetarian' },
  { name: 'Cucumber Cottage Pot', description: 'Cottage cheese with cucumber and dill.', meal_type: 'snack', cooking_tip: 'Choose lower-sodium cottage cheese and rinse if needed.', salt_level: 'low', time_minutes: 5, meal_time: '16:00', diet_type: 'vegetarian' },
  { name: 'Berry Chia Cup', description: 'Chia seeds and berries in unsweetened milk.', meal_type: 'snack', cooking_tip: 'Leave overnight and sweeten naturally with berries.', salt_level: 'very low', time_minutes: 10, meal_time: '16:30', diet_type: 'vegetarian' },
];

export const mealIngredients: Record<string, string> = {
  'Banana Cinnamon Oats': 'rolled oats, banana, cinnamon, low-fat milk',
  'Apple Walnut Porridge': 'oats, apple, walnuts, low-fat milk',
  'Spinach Egg Toast': 'spinach, egg, whole-grain bread',
  'Berry Yogurt Bowl': 'plain yogurt, berries, oats',
  'Garden Lentil Soup': 'lentils, carrots, celery, herbs',
  'Chicken Avocado Wrap': 'chicken, avocado, greens, whole-grain wrap',
  'Tomato Chickpea Salad': 'tomatoes, chickpeas, cucumber, herbs',
  'Sweet Potato Quinoa Bowl': 'sweet potato, quinoa, greens, lemon',
  'Herb Baked Chicken': 'chicken, lemon, herbs, vegetables',
  'Mild Salmon and Greens': 'salmon, broccoli, green beans',
  'Vegetable Rice Pilaf': 'brown rice, peas, carrots, garlic',
  'Turkey Courgette Traybake': 'turkey, courgette, tomatoes, herbs',
  'Pear and Almond Bites': 'pear, unsalted almonds',
  'Banana Oat Muffin': 'banana, oats, cinnamon',
  'Cucumber Cottage Pot': 'cottage cheese, cucumber, dill',
  'Berry Chia Cup': 'chia seeds, berries, unsweetened milk',
};

export const mealCookingSteps: Record<string, string> = {
  'Banana Cinnamon Oats': 'Place oats and low-fat milk in a small pan.|Warm gently and stir for 5–7 minutes until soft.|Slice the banana and stir it in with cinnamon.',
  'Apple Walnut Porridge': 'Chop the apple into small pieces.|Cook oats with milk and apple until soft.|Top with dry-toasted walnuts.',
  'Spinach Egg Toast': 'Wash and dry the spinach.|Cook the spinach gently with the egg.|Serve over lightly toasted whole-grain bread.',
  'Berry Yogurt Bowl': 'Place plain yogurt in a bowl.|Add washed berries and oats.|Stir gently and serve.',
  'Garden Lentil Soup': 'Chop the lentils and vegetables into small pieces.|Simmer vegetables and lentils in no-salt stock.|Cook until soft, then add herbs.',
  'Chicken Avocado Wrap': 'Warm the wrap gently.|Slice cooked chicken and avocado.|Fill the wrap with greens and serve.',
  'Tomato Chickpea Salad': 'Drain and rinse the chickpeas.|Chop tomato and cucumber.|Mix everything with herbs and lemon juice.',
  'Sweet Potato Quinoa Bowl': 'Cube and roast the sweet potato.|Cook the quinoa according to the packet.|Add greens and lemon, then serve.',
  'Herb Baked Chicken': 'Prepare the chicken and vegetables.|Season with lemon and dried herbs.|Bake until the chicken is fully cooked.',
  'Mild Salmon and Greens': 'Place salmon in a baking dish.|Steam broccoli and green beans.|Bake or grill the salmon until cooked through.',
  'Vegetable Rice Pilaf': 'Rinse the brown rice.|Cook rice with chopped vegetables and garlic.|Let stand, then fluff and serve.',
  'Turkey Courgette Traybake': 'Slice courgette and tomatoes.|Place plain turkey and vegetables on a tray.|Bake with herbs until fully cooked.',
  'Pear and Almond Bites': 'Wash and slice the pear.|Add a small portion of unsalted almonds.|Serve immediately.',
  'Banana Oat Muffin': 'Mash the ripe banana.|Mix with oats and cinnamon.|Bake in small muffin portions until set.',
  'Cucumber Cottage Pot': 'Wash and dice the cucumber.|Place cottage cheese in a bowl.|Top with cucumber and dill.',
  'Berry Chia Cup': 'Mix chia seeds with unsweetened milk.|Add berries and stir well.|Leave to soften before serving.',
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndInitializeDatabase();
  }
  return databasePromise;
}

async function openAndInitializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('lowspark.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      remote_id TEXT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
      cooking_tip TEXT NOT NULL,
      salt_level TEXT NOT NULL CHECK (salt_level IN ('low', 'very low')),
      time_minutes INTEGER NOT NULL,
      meal_time TEXT NOT NULL,
      diet_type TEXT NOT NULL DEFAULT 'vegetarian' CHECK (diet_type IN ('vegetarian', 'non-vegetarian')),
      ingredients TEXT NOT NULL DEFAULT '',
      cooking_steps TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS favourites (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      meal_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE,
      UNIQUE (user_id, meal_id)
    );

    CREATE TABLE IF NOT EXISTS grocery_items (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      meal_id INTEGER,
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit TEXT,
      category TEXT,
      is_checked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE SET NULL
    );
  `);

  const favouriteColumns = await db.getAllAsync<{ name: string; type: string }>(
    'PRAGMA table_info(favourites)',
  );
  const favouriteIdColumn = favouriteColumns.find((column) => column.name === 'id');
  const hasUuidSchema =
    favouriteIdColumn?.type === 'TEXT' &&
    favouriteColumns.some((column) => column.name === 'sync_status');

  if (!hasUuidSchema) {
    await db.withTransactionAsync(async () => {
      const existing = await db.getAllAsync<{
        user_id: string;
        meal_id: number;
        created_at: string;
      }>(
        'SELECT user_id, meal_id, created_at FROM favourites',
      );

      await db.execAsync('DROP TABLE favourites');
      await db.execAsync(`
        CREATE TABLE favourites (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          meal_id INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          deleted_at TEXT,
          sync_status TEXT NOT NULL DEFAULT 'pending',
          FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE,
          UNIQUE (user_id, meal_id)
        )
      `);

      for (const favourite of existing) {
        await db.runAsync(
          `INSERT OR IGNORE INTO favourites
            (id, user_id, meal_id, created_at, sync_status)
           VALUES (?, ?, ?, ?, 'pending')`,
          randomUUID(),
          favourite.user_id,
          favourite.meal_id,
          favourite.created_at,
        );
      }
    });
  }

  const dietColumn = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM pragma_table_info('meals') WHERE name = 'diet_type'",
  );
  if (!dietColumn) {
    await db.execAsync(
      "ALTER TABLE meals ADD COLUMN diet_type TEXT NOT NULL DEFAULT 'vegetarian' CHECK (diet_type IN ('vegetarian', 'non-vegetarian'))",
    );
  }

  const ingredientsColumn = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM pragma_table_info('meals') WHERE name = 'ingredients'",
  );
  if (!ingredientsColumn) {
    await db.execAsync(
      "ALTER TABLE meals ADD COLUMN ingredients TEXT NOT NULL DEFAULT ''",
    );
  }

  const cookingStepsColumn = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM pragma_table_info('meals') WHERE name = 'cooking_steps'",
  );
  if (!cookingStepsColumn) {
    await db.execAsync(
      "ALTER TABLE meals ADD COLUMN cooking_steps TEXT NOT NULL DEFAULT ''",
    );
  }

  const remoteMealIdColumn = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM pragma_table_info('meals') WHERE name = 'remote_id'",
  );
  if (!remoteMealIdColumn) {
    await db.execAsync(
      "ALTER TABLE meals ADD COLUMN remote_id TEXT",
    );
  }

  const groceryColumns = await db.getAllAsync<{ name: string; type: string }>(
    'PRAGMA table_info(grocery_items)',
  );
  const groceryIdColumn = groceryColumns.find((column) => column.name === 'id');
  const hasUuidGrocerySchema =
    groceryIdColumn?.type === 'TEXT' &&
    groceryColumns.some((column) => column.name === 'sync_status');

  if (!hasUuidGrocerySchema) {
    await db.withTransactionAsync(async () => {
      const existing = await db.getAllAsync<{
        user_id: string;
        meal_id: number | null;
        name: string;
        quantity: number | null;
        unit: string | null;
        category: string | null;
        is_checked: number;
        created_at: string;
      }>(
        `SELECT user_id, meal_id, name, quantity, unit, category,
                is_checked, created_at
         FROM grocery_items`,
      );

      await db.execAsync('DROP TABLE grocery_items');
      await db.execAsync(`
        CREATE TABLE grocery_items (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          meal_id INTEGER,
          name TEXT NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          unit TEXT,
          category TEXT,
          is_checked INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          deleted_at TEXT,
          sync_status TEXT NOT NULL DEFAULT 'pending',
          FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE SET NULL
        )
      `);

      for (const item of existing) {
        await db.runAsync(
          `INSERT INTO grocery_items
            (id, user_id, meal_id, name, quantity, unit, category,
             is_checked, created_at, sync_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
          randomUUID(),
          item.user_id,
          item.meal_id,
          item.name,
          Number.isFinite(Number(item.quantity)) ? Number(item.quantity) : 1,
          item.unit,
          item.category,
          item.is_checked,
          item.created_at,
        );
      }
    });
  }

  await db.execAsync(`
    CREATE UNIQUE INDEX IF NOT EXISTS ux_grocery_items_user_name
    ON grocery_items(user_id, lower(trim(name)))
    WHERE deleted_at IS NULL;
  `);

  await db.withTransactionAsync(async () => {
    for (const meal of sampleMeals) {
      await db.runAsync(
        `INSERT OR IGNORE INTO meals
          (name, description, meal_type, cooking_tip, salt_level, time_minutes, meal_time, diet_type, ingredients, cooking_steps, remote_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        meal.name,
        meal.description,
        meal.meal_type,
        meal.cooking_tip,
        meal.salt_level,
        meal.time_minutes,
        meal.meal_time,
        meal.diet_type,
        mealIngredients[meal.name] ?? '',
        mealCookingSteps[meal.name] ?? '',
        randomUUID(),
      );
      await db.runAsync(
        'UPDATE meals SET diet_type = ?, ingredients = ?, cooking_steps = ?, remote_id = COALESCE(remote_id, ?) WHERE name = ?',
        meal.diet_type,
        mealIngredients[meal.name] ?? '',
        mealCookingSteps[meal.name] ?? '',
        randomUUID(),
        meal.name,
      );
    }
  });

  const verification = await verifyMeals(db);
  if (!verification.valid) {
    throw new Error(
      `Meal seed verification failed: ${JSON.stringify(verification)}`,
    );
  }

  console.log('Lowspark SQLite meal verification:', verification);
  return db;
}

export async function verifyMeals(
  db?: SQLite.SQLiteDatabase,
): Promise<MealVerification> {
  const activeDb = db ?? await getDatabase();
  const totalRow = await activeDb.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM meals',
  );
  const counts = await activeDb.getAllAsync<{ meal_type: MealType; count: number }>(
    'SELECT meal_type, COUNT(*) AS count FROM meals GROUP BY meal_type',
  );

  const countMap = Object.fromEntries(
    counts.map((row) => [row.meal_type, row.count]),
  ) as Partial<Record<MealType, number>>;

  const result: MealVerification = {
    total: totalRow?.total ?? 0,
    breakfast: countMap.breakfast ?? 0,
    lunch: countMap.lunch ?? 0,
    dinner: countMap.dinner ?? 0,
    snack: countMap.snack ?? 0,
    valid: false,
  };

  result.valid =
    result.total === 16 &&
    result.breakfast === 4 &&
    result.lunch === 4 &&
    result.dinner === 4 &&
    result.snack === 4;

  return result;
}

export async function getMeals(mealType?: MealType): Promise<Meal[]> {
  const db = await getDatabase();
  if (mealType) {
    return db.getAllAsync<Meal>(
      'SELECT * FROM meals WHERE meal_type = ? ORDER BY meal_time',
      mealType,
    );
  }
  return db.getAllAsync<Meal>('SELECT * FROM meals ORDER BY meal_time');
}

export async function getFavouriteMealIds(
  userId = 'local-user',
): Promise<number[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ meal_id: number }>(
    `SELECT meal_id
     FROM favourites
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    userId,
  );
  return rows.map((row) => row.meal_id);
}

export async function toggleFavourite(
  mealId: number,
  userId = 'local-user',
): Promise<{ isFavourite: boolean; favouriteId: string | null }> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id
     FROM favourites
     WHERE user_id = ? AND meal_id = ? AND deleted_at IS NULL`,
    userId,
    mealId,
  );

  if (existing) {
    await db.runAsync(
      `UPDATE favourites
       SET deleted_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP,
           sync_status = 'pending'
       WHERE id = ?`,
      existing.id,
    );
    return { isFavourite: false, favouriteId: existing.id };
  }

  const favouriteId = randomUUID();
  await db.runAsync(
    `INSERT INTO favourites
      (id, user_id, meal_id, sync_status)
     VALUES (?, ?, ?, 'pending')
     ON CONFLICT(user_id, meal_id) DO UPDATE SET
       deleted_at = NULL,
       updated_at = CURRENT_TIMESTAMP,
       sync_status = 'pending'`,
    favouriteId,
    userId,
    mealId,
  );

  const saved = await db.getFirstAsync<{ id: string }>(
    `SELECT id
     FROM favourites
     WHERE user_id = ? AND meal_id = ? AND deleted_at IS NULL`,
    userId,
    mealId,
  );
  return { isFavourite: true, favouriteId: saved?.id ?? favouriteId };
}

export type PendingFavourite = {
  id: string;
  meal_id: number;
  remote_meal_id: string | null;
  deleted_at: string | null;
};

export type PendingGroceryItem = {
  id: string;
  meal_id: number | null;
  remote_meal_id: string | null;
  name: string;
  quantity: number;
  unit: string | null;
  category: string | null;
  is_checked: number;
  deleted_at: string | null;
};

export async function migrateGuestDataToUser(
  authenticatedUserId: string,
): Promise<{ favouritesMigrated: number; groceriesMigrated: number }> {
  if (authenticatedUserId === 'local-user') {
    return { favouritesMigrated: 0, groceriesMigrated: 0 };
  }

  const db = await getDatabase();
  let favouritesMigrated = 0;
  let groceriesMigrated = 0;

  await db.withTransactionAsync(async () => {
    const guestFavourites = await db.getAllAsync<{
      id: string;
      meal_id: number;
      deleted_at: string | null;
    }>(
      `SELECT id, meal_id, deleted_at
       FROM favourites
       WHERE user_id = 'local-user'`,
    );

    for (const favourite of guestFavourites) {
      const existing = await db.getFirstAsync<{ id: string }>(
        `SELECT id
         FROM favourites
         WHERE user_id = ? AND meal_id = ?`,
        authenticatedUserId,
        favourite.meal_id,
      );

      if (existing) {
        await db.runAsync(
          `UPDATE favourites
           SET deleted_at = ?,
               updated_at = CURRENT_TIMESTAMP,
               sync_status = 'pending'
           WHERE id = ?`,
          favourite.deleted_at,
          existing.id,
        );
        await db.runAsync(
          'DELETE FROM favourites WHERE id = ?',
          favourite.id,
        );
      } else {
        await db.runAsync(
          `UPDATE favourites
           SET user_id = ?,
               sync_status = 'pending',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          authenticatedUserId,
          favourite.id,
        );
      }
      favouritesMigrated += 1;
    }

    const guestGroceries = await db.getAllAsync<{
      id: string;
      meal_id: number | null;
      name: string;
      quantity: number;
      unit: string | null;
      category: string | null;
      is_checked: number;
      deleted_at: string | null;
    }>(
      `SELECT id, meal_id, name, quantity, unit, category,
              is_checked, deleted_at
       FROM grocery_items
       WHERE user_id = 'local-user'`,
    );

    for (const item of guestGroceries) {
      const existing = await db.getFirstAsync<{
        id: string;
        quantity: number;
        deleted_at: string | null;
      }>(
        `SELECT id, quantity, deleted_at
         FROM grocery_items
         WHERE user_id = ? AND lower(trim(name)) = lower(trim(?))`,
        authenticatedUserId,
        item.name,
      );

      if (existing) {
        await db.runAsync(
          `UPDATE grocery_items
           SET quantity = quantity + ?,
               is_checked = ?,
               meal_id = COALESCE(meal_id, ?),
               deleted_at = ?,
               updated_at = CURRENT_TIMESTAMP,
               sync_status = 'pending'
           WHERE id = ?`,
          item.quantity,
          item.is_checked,
          item.meal_id,
          item.deleted_at,
          existing.id,
        );
        await db.runAsync(
          'DELETE FROM grocery_items WHERE id = ?',
          item.id,
        );
      } else {
        await db.runAsync(
          `UPDATE grocery_items
           SET user_id = ?,
               sync_status = 'pending',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          authenticatedUserId,
          item.id,
        );
      }
      groceriesMigrated += 1;
    }
  });

  return { favouritesMigrated, groceriesMigrated };
}

export async function getPendingFavourites(
  userId: string,
): Promise<PendingFavourite[]> {
  const db = await getDatabase();
  return db.getAllAsync<PendingFavourite>(
    `SELECT f.id,
            f.meal_id,
            m.remote_id AS remote_meal_id,
            f.deleted_at
     FROM favourites f
     LEFT JOIN meals m ON m.id = f.meal_id
     WHERE f.user_id = ? AND f.sync_status = 'pending'
     ORDER BY f.updated_at`,
    userId,
  );
}

export async function getPendingGroceryItems(
  userId: string,
): Promise<PendingGroceryItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<PendingGroceryItem>(
    `SELECT g.id,
            g.meal_id,
            m.remote_id AS remote_meal_id,
            g.name,
            g.quantity,
            g.unit,
            g.category,
            g.is_checked,
            g.deleted_at
     FROM grocery_items g
     LEFT JOIN meals m ON m.id = g.meal_id
     WHERE g.user_id = ? AND g.sync_status = 'pending'
     ORDER BY g.updated_at`,
    userId,
  );
}

export async function markFavouriteSynced(
  favouriteId: string,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE favourites
     SET sync_status = 'synced',
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    favouriteId,
  );
}

export async function markGrocerySynced(
  groceryId: string,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE grocery_items
     SET sync_status = 'synced',
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    groceryId,
  );
}

export async function getGroceryItems(
  userId = 'local-user',
): Promise<GroceryItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<GroceryItem>(
    `SELECT *
     FROM grocery_items
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY name COLLATE NOCASE`,
    userId,
  );
}

export async function addMealIngredientsToGrocery(
  meal: Meal,
  userId = 'local-user',
): Promise<{ added: number; quantityUpdates: number }> {
  const db = await getDatabase();
  let added = 0;
  let quantityUpdates = 0;

  await db.withTransactionAsync(async () => {
    for (const rawIngredient of meal.ingredients.split(',')) {
      const name = rawIngredient.trim();
      if (!name) {
        continue;
      }

      const existing = await db.getFirstAsync<{ id: string; quantity: number }>(
        `SELECT id, quantity
         FROM grocery_items
         WHERE user_id = ? AND lower(trim(name)) = lower(trim(?))
           AND deleted_at IS NULL`,
        userId,
        name,
      );

      if (existing) {
        await db.runAsync(
          `UPDATE grocery_items
           SET quantity = quantity + 1,
               meal_id = COALESCE(meal_id, ?),
               updated_at = CURRENT_TIMESTAMP,
               sync_status = 'pending'
           WHERE id = ?`,
          meal.id,
          existing.id,
        );
        quantityUpdates += 1;
      } else {
        await db.runAsync(
          `INSERT INTO grocery_items
            (id, user_id, meal_id, name, quantity, sync_status)
           VALUES (?, ?, ?, ?, 1, 'pending')`,
          randomUUID(),
          userId,
          meal.id,
          name,
        );
        added += 1;
      }
    }
  });

  return { added, quantityUpdates };
}

export async function toggleGroceryItem(
  itemId: string,
  userId = 'local-user',
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE grocery_items
     SET is_checked = CASE is_checked WHEN 1 THEN 0 ELSE 1 END,
         updated_at = CURRENT_TIMESTAMP,
         sync_status = 'pending'
     WHERE id = ? AND user_id = ?`,
    itemId,
    userId,
  );
}

export async function deleteGroceryItem(
  itemId: string,
  userId = 'local-user',
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE grocery_items
     SET deleted_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP,
         sync_status = 'pending'
     WHERE id = ? AND user_id = ?`,
    itemId,
    userId,
  );
}

export async function clearPurchasedGroceryItems(
  userId = 'local-user',
): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `UPDATE grocery_items
     SET deleted_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP,
         sync_status = 'pending'
     WHERE user_id = ? AND is_checked = 1 AND deleted_at IS NULL`,
    userId,
  );
  return result.changes;
}

export async function addManualGroceryItem(
  name: string,
  quantity: number,
  userId = 'local-user',
): Promise<{ isNew: boolean; quantity: number }> {
  const normalizedName = name.trim();
  if (!normalizedName) {
    throw new Error('Enter an item name.');
  }

  const normalizedQuantity =
    Number.isFinite(quantity) && quantity > 0
      ? Math.floor(quantity)
      : 1;
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string; quantity: number }>(
    `SELECT id, quantity
     FROM grocery_items
     WHERE user_id = ? AND lower(trim(name)) = lower(trim(?))
       AND deleted_at IS NULL`,
    userId,
    normalizedName,
  );

  if (existing) {
    const updatedQuantity = existing.quantity + normalizedQuantity;
    await db.runAsync(
      `UPDATE grocery_items
       SET quantity = ?,
           updated_at = CURRENT_TIMESTAMP,
           sync_status = 'pending'
       WHERE id = ?`,
      updatedQuantity,
      existing.id,
    );
    return { isNew: false, quantity: updatedQuantity };
  }

  await db.runAsync(
    `INSERT INTO grocery_items
      (id, user_id, meal_id, name, quantity, sync_status)
     VALUES (?, ?, NULL, ?, ?, 'pending')`,
    randomUUID(),
    userId,
    normalizedName,
    normalizedQuantity,
  );
  return { isNew: true, quantity: normalizedQuantity };
}
