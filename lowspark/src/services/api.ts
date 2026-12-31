export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type ApiMeal = {
  id: string;
  name: string;
  description?: string | null;
  meal_type: MealType;
  ingredients?: object[];
  preparation_notes?: string | null;
  image_url?: string | null;
};

export type Favourite = {
  id: string;
  user_id: string;
  meal_id: string;
  created_at?: string;
  deleted_at?: string | null;
};

export type GroceryItem = {
  id: string;
  user_id: string;
  meal_id?: string | null;
  name: string;
  quantity?: number | null;
  unit?: string | null;
  category?: string | null;
  is_checked: boolean;
  created_at?: string;
  deleted_at?: string | null;
};

type RequestOptions = {
  accessToken?: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
};

function getApiUrl(): string {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!apiUrl) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured. Add it to the Expo .env file.',
    );
  }
  return apiUrl.replace(/\/$/, '');
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined
        ? undefined
        : JSON.stringify(options.body),
    });
  } catch {
    throw new Error(
      'The Lowspark API could not be reached. Your saved local data is still available.',
    );
  }

  if (!response.ok) {
    let detail = `API request failed (${response.status}).`;
    try {
      const errorBody = await response.json() as { detail?: string };
      if (errorBody.detail) {
        detail = errorBody.detail;
      }
    } catch {
      // Keep the status-based message when the response is not JSON.
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return await response.json() as T;
}

export async function listMeals(mealType?: MealType): Promise<ApiMeal[]> {
  const query = mealType
    ? `?meal_type=${encodeURIComponent(mealType)}`
    : '';
  return apiRequest<ApiMeal[]>(`/api/meals${query}`);
}

export async function getMeal(mealId: string): Promise<ApiMeal> {
  return apiRequest<ApiMeal>(`/api/meals/${encodeURIComponent(mealId)}`);
}

export async function createMeal(
  meal: Omit<ApiMeal, 'id'>,
  accessToken: string,
  mealId?: string,
): Promise<ApiMeal> {
  return apiRequest<ApiMeal>('/api/meals', {
    method: 'POST',
    accessToken,
    body: mealId ? { id: mealId, ...meal } : meal,
  });
}

export async function listFavourites(accessToken: string): Promise<Favourite[]> {
  return apiRequest<Favourite[]>('/api/favourites', { accessToken });
}

export async function createFavourite(
  mealId: string,
  accessToken: string,
  favouriteId?: string,
): Promise<Favourite> {
  return apiRequest<Favourite>('/api/favourites', {
    method: 'POST',
    accessToken,
    body: favouriteId
      ? { id: favouriteId, meal_id: mealId }
      : { meal_id: mealId },
  });
}

export async function deleteFavourite(
  favouriteId: string,
  accessToken: string,
): Promise<void> {
  await apiRequest<void>(`/api/favourites/${encodeURIComponent(favouriteId)}`, {
    method: 'DELETE',
    accessToken,
  });
}

export async function listGroceryItems(
  accessToken: string,
): Promise<GroceryItem[]> {
  return apiRequest<GroceryItem[]>('/api/grocery-items', { accessToken });
}

export async function createGroceryItem(
  item: Omit<GroceryItem, 'id' | 'user_id'>,
  accessToken: string,
  itemId?: string,
): Promise<GroceryItem> {
  return apiRequest<GroceryItem>('/api/grocery-items', {
    method: 'POST',
    accessToken,
    body: itemId ? { id: itemId, ...item } : item,
  });
}

export async function updateGroceryItem(
  itemId: string,
  changes: Partial<Omit<GroceryItem, 'id' | 'user_id'>>,
  accessToken: string,
): Promise<GroceryItem> {
  return apiRequest<GroceryItem>(
    `/api/grocery-items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      accessToken,
      body: changes,
    },
  );
}

export async function deleteGroceryItem(
  itemId: string,
  accessToken: string,
): Promise<void> {
  await apiRequest<void>(
    `/api/grocery-items/${encodeURIComponent(itemId)}`,
    {
      method: 'DELETE',
      accessToken,
    },
  );
}
