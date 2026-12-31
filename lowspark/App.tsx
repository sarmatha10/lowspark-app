import { StatusBar } from 'expo-status-bar';
import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  Pressable,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type TextProps,
} from 'react-native';
import {
  clearPurchasedGroceryItems,
  addManualGroceryItem,
  addMealIngredientsToGrocery,
  deleteGroceryItem,
  getGroceryItems,
  getMeals,
  getFavouriteMealIds,
  type Meal,
  type GroceryItem,
  type MealVerification,
  toggleFavourite,
  toggleGroceryItem,
  verifyMeals,
  migrateGuestDataToUser,
} from './src/services/sqlite';
import { listMeals } from './src/services/api';
import {
  getSupabaseSession,
  loginWithEmail,
  logoutOfSupabase,
  registerWithEmail,
  supabase,
} from './src/services/auth';
import { syncPendingData, type SyncResult } from './src/services/sync';

type TabId = 'home' | 'meals' | 'favourites' | 'grocery' | 'settings';
type MealFilter = 'all' | 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'vegetarian';

const TextScaleContext = createContext(1);

function ScaledText({ style, ...props }: TextProps) {
  const textScale = useContext(TextScaleContext);
  const flatStyle = StyleSheet.flatten(style);
  const scaledStyle = flatStyle
    ? {
        ...flatStyle,
        ...(typeof flatStyle.fontSize === 'number'
          ? { fontSize: flatStyle.fontSize * textScale }
          : {}),
        ...(typeof flatStyle.lineHeight === 'number'
          ? { lineHeight: flatStyle.lineHeight * textScale }
          : {}),
      }
    : undefined;

  return <RNText {...props} style={scaledStyle} />;
}

const tabs: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'meals', label: 'Meals', icon: '◉' },
  { id: 'favourites', label: 'Favourites', icon: '♥' },
  { id: 'grocery', label: 'Grocery', icon: '✓' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

type AppButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
};

function AppButton({ label, onPress, variant = 'primary' }: AppButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' ? styles.buttonSecondary : styles.buttonPrimary,
        pressed && styles.buttonPressed,
      ]}
    >
      <ScaledText
        style={[
          styles.buttonText,
          variant === 'secondary'
            ? styles.buttonTextSecondary
            : styles.buttonTextPrimary,
        ]}
      >
        {label}
      </ScaledText>
    </Pressable>
  );
}

type CardProps = {
  children: React.ReactNode;
};

function Card({ children }: CardProps) {
  return <View style={styles.card}>{children}</View>;
}

type AppInputProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
};

function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
}: AppInputProps) {
  const textScale = useContext(TextScaleContext);
  return (
    <View style={styles.inputGroup}>
      <ScaledText style={styles.inputLabel}>{label}</ScaledText>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#686868"
        style={[
          styles.input,
          { fontSize: 20 * textScale, lineHeight: 28 * textScale },
        ]}
      />
    </View>
  );
}

type MealCardProps = {
  title: string;
  time: string;
  detail: string;
  accent: string;
  onPress?: () => void;
  isFavourite?: boolean;
  onToggleFavourite?: () => void;
};

function MealCard({
  title,
  time,
  detail,
  accent,
  onPress,
  isFavourite = false,
  onToggleFavourite,
}: MealCardProps) {
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${title} details`}
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.buttonPressed]}
      >
        <View style={[styles.mealAccent, { backgroundColor: accent }]} />
        <View style={styles.mealContent}>
          <ScaledText style={styles.mealTime}>{time}</ScaledText>
          <ScaledText style={styles.mealTitle}>{title}</ScaledText>
          <ScaledText style={styles.mealDetail}>{detail}</ScaledText>
        </View>
      </Pressable>
      {onToggleFavourite ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isFavourite
              ? `Remove ${title} from favourites`
              : `Add ${title} to favourites`
          }
          accessibilityState={{ selected: isFavourite }}
          onPress={onToggleFavourite}
          style={({ pressed }) => [
            styles.heartButton,
            isFavourite && styles.heartButtonActive,
            pressed && styles.buttonPressed,
          ]}
        >
          <ScaledText
            style={[
              styles.heartButtonText,
              isFavourite && styles.heartButtonTextActive,
            ]}
          >
            ♥
          </ScaledText>
        </Pressable>
      ) : null}
    </Card>
  );
}

export default function App() {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [verification, setVerification] =
    useState<MealVerification | null>(null);
  const [isLoadingMeals, setIsLoadingMeals] = useState(true);
  const [mealError, setMealError] = useState<string | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [mealFilter, setMealFilter] = useState<MealFilter>('all');
  const [favouriteMealIds, setFavouriteMealIds] = useState<number[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [groceryFeedback, setGroceryFeedback] = useState<string | null>(null);
  const [manualItemName, setManualItemName] = useState('');
  const [manualItemQuantity, setManualItemQuantity] = useState('1');
  const [manualItemError, setManualItemError] = useState<string | null>(null);
  const [showClearConfirmation, setShowClearConfirmation] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [extraLargeText, setExtraLargeText] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState('local-user');
  const [authUserEmail, setAuthUserEmail] = useState('');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  const toggleMealFavourite = useCallback(async (mealId: number) => {
    setFavouriteMealIds((currentIds) =>
      currentIds.includes(mealId)
        ? currentIds.filter((id) => id !== mealId)
        : [...currentIds, mealId],
    );

    try {
      const result = await toggleFavourite(mealId, authUserId);
      setFavouriteMealIds((currentIds) =>
        result.isFavourite
          ? currentIds.includes(mealId)
            ? currentIds
            : [...currentIds, mealId]
          : currentIds.filter((id) => id !== mealId),
      );
    } catch {
      setFavouriteMealIds(await getFavouriteMealIds(authUserId));
    }
  }, [authUserId]);

  const refreshGroceryItems = useCallback(async () => {
    setGroceryItems(await getGroceryItems(authUserId));
  }, [authUserId]);

  const addSelectedMealToGrocery = useCallback(async (meal: Meal) => {
    const result = await addMealIngredientsToGrocery(meal, authUserId);
    await refreshGroceryItems();
    setGroceryFeedback(
      result.quantityUpdates > 0
        ? `${result.quantityUpdates} existing item${result.quantityUpdates === 1 ? '' : 's'} updated`
        : `${result.added} ingredient${result.added === 1 ? '' : 's'} added`,
    );
  }, [authUserId, refreshGroceryItems]);

  const addManualItem = useCallback(async () => {
    const trimmedName = manualItemName.trim();
    if (!trimmedName) {
      setManualItemError('Please enter an item name.');
      return;
    }

    const parsedQuantity = Number(manualItemQuantity);
    const quantity =
      Number.isFinite(parsedQuantity) && parsedQuantity > 0
        ? Math.floor(parsedQuantity)
        : 1;

    setManualItemError(null);
    const result =
      await addManualGroceryItem(trimmedName, quantity, authUserId);
    await refreshGroceryItems();
    setManualItemName('');
    setManualItemQuantity('1');
    setGroceryFeedback(
      result.isNew
        ? `${trimmedName} added`
        : `${trimmedName} updated to quantity ${result.quantity}`,
    );
  }, [
    authUserId,
    manualItemName,
    manualItemQuantity,
    refreshGroceryItems,
  ]);

  const clearPurchasedItems = useCallback((purchasedCount: number) => {
    if (purchasedCount === 0) {
      setGroceryFeedback('Mark an item as purchased before clearing it.');
      return;
    }
    setShowClearConfirmation(true);
  }, [refreshGroceryItems]);

  const sharePendingGroceryItems = useCallback(async () => {
    const pendingItems = groceryItems.filter(
      (item) => item.is_checked === 0,
    );

    if (pendingItems.length === 0) {
      setShareFeedback(
        'All grocery items are purchased. There is no pending list to share.',
      );
      return;
    }

    const itemLines = pendingItems
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((item) => `• ${item.name} — Quantity: ${item.quantity}`)
      .join('\n');
    const message =
      `Lowspark grocery list\nPlease buy:\n${itemLines}\n\nThank you!`;

    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({
            title: 'Lowspark grocery list',
            text: message,
          });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(message);
          setShareFeedback('Grocery list copied. Paste it into WhatsApp.');
        } else {
          setShareFeedback(
            'Sharing is not available in this browser. Copy the list manually.',
          );
        }
      } else {
        await Share.share({
          title: 'Lowspark grocery list',
          message,
        });
      }
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === 'AbortError'
      ) {
        setShareFeedback('Sharing cancelled.');
      } else {
        setShareFeedback('Could not open the share sheet. Please try again.');
      }
    }
  }, [groceryItems]);

  const loadMeals = useCallback(async () => {
    setIsLoadingMeals(true);
    setMealError(null);

    try {
      const [loadedMeals, mealVerification, favouriteIds, localGroceryItems] = await Promise.all([
        getMeals(),
        verifyMeals(),
        getFavouriteMealIds(authUserId),
        getGroceryItems(authUserId),
      ]);
      setMeals(loadedMeals);
      setVerification(mealVerification);
      setFavouriteMealIds(favouriteIds);
      setGroceryItems(localGroceryItems);
      setIsLoadingMeals(false);
    } catch {
      setMealError(
        'The local meal database could not be opened. Please reopen the app.',
      );
      setIsLoadingMeals(false);
    }

    try {
      await listMeals();
      setMealError(null);
    } catch (error) {
      setMealError(
        error instanceof Error
          ? error.message
          : 'The Lowspark API could not be reached.',
      );
    }
  }, [authUserId]);

  useEffect(() => {
    void loadMeals();
  }, [loadMeals]);

  useEffect(() => {
    const loadPreferences = async () => {
      const savedTextSize = await Storage.getItem('lowspark.extraLargeText');
      const savedLoginState = await Storage.getItem('lowspark.isLoggedIn');
      setExtraLargeText(savedTextSize === 'true');
      setIsLoggedIn(savedLoginState === 'true');
      setPreferencesLoaded(true);

      const session = await getSupabaseSession();
      if (session?.user) {
        setIsLoggedIn(true);
        setAuthUserId(session.user.id);
        setAuthUserEmail(session.user.email ?? '');
        await migrateGuestDataToUser(session.user.id);
        void syncPendingData().then(setSyncResult);
      }
    };
    void loadPreferences();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    void syncPendingData().then(setSyncResult);
    const intervalId = setInterval(() => {
      void syncPendingData().then(setSyncResult);
    }, 30000);

    return () => {
      clearInterval(intervalId);
    };
  }, [isLoggedIn, authUserId]);

  useEffect(() => {
    if (!supabase) {
      return;
    }
    const subscription = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setIsLoggedIn(true);
          setAuthUserId(session.user.id);
          setAuthUserEmail(session.user.email ?? '');
          void Storage.setItem('lowspark.isLoggedIn', 'true');
          void migrateGuestDataToUser(session.user.id);
          void syncPendingData().then(setSyncResult);
        } else {
          setIsLoggedIn(false);
          setAuthUserId('local-user');
          setAuthUserEmail('');
          void Storage.setItem('lowspark.isLoggedIn', 'false');
        }
      },
    );
    return () => {
      subscription.data.subscription.unsubscribe();
    };
  }, []);

  const toggleExtraLargeText = useCallback(async () => {
    const nextValue = !extraLargeText;
    setExtraLargeText(nextValue);
    await Storage.setItem('lowspark.extraLargeText', String(nextValue));
  }, [extraLargeText]);

  const continueAsGuest = useCallback(async () => {
    if (supabase) {
      await logoutOfSupabase();
    }
    setAuthMode(null);
    setAuthMessage('Guest mode active. All features work with SQLite.');
    setIsLoggedIn(false);
    setAuthUserId('local-user');
    setAuthUserEmail('');
    await Storage.setItem('lowspark.isLoggedIn', 'false');
  }, []);

  const submitAuth = useCallback(async () => {
    const email = authEmail.trim();
    if (!email || !authPassword) {
      setAuthMessage('Enter your email and password.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthMessage('Password must be at least 6 characters.');
      return;
    }

    const result =
      authMode === 'register'
        ? await registerWithEmail(email, authPassword)
        : await loginWithEmail(email, authPassword);
    setAuthMessage(result.message);
    if (result.ok && result.session?.user) {
      setIsLoggedIn(true);
      setAuthUserId(result.session.user.id);
      setAuthUserEmail(result.session.user.email ?? email);
      setAuthMode(null);
      await Storage.setItem('lowspark.isLoggedIn', 'true');
      await migrateGuestDataToUser(result.session.user.id);
      void syncPendingData().then(setSyncResult);
    }
  }, [authEmail, authPassword, authMode]);

  const logout = useCallback(async () => {
    const result = await logoutOfSupabase();
    setAuthMessage(result.message);
    setIsLoggedIn(false);
    setAuthUserId('local-user');
    setAuthUserEmail('');
    setAuthMode(null);
    await Storage.setItem('lowspark.isLoggedIn', 'false');
  }, []);

  const renderContent = () => {
    if (activeTab === 'meals') {
      if (selectedMeal) {
        return (
          <View>
            <AppButton
              label="← Back to meals"
              variant="secondary"
              onPress={() => setSelectedMeal(null)}
            />
            <View style={styles.detailSpacer} />
            <Card>
              <ScaledText style={styles.detailType}>
                {selectedMeal.meal_type.toUpperCase()}
              </ScaledText>
              <ScaledText style={styles.detailTitle}>{selectedMeal.name}</ScaledText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  favouriteMealIds.includes(selectedMeal.id)
                    ? `Remove ${selectedMeal.name} from favourites`
                    : `Add ${selectedMeal.name} to favourites`
                }
                accessibilityState={{
                  selected: favouriteMealIds.includes(selectedMeal.id),
                }}
                onPress={() => void toggleMealFavourite(selectedMeal.id)}
                style={({ pressed }) => [
                  styles.detailHeartButton,
                  favouriteMealIds.includes(selectedMeal.id)
                    ? styles.detailHeartButtonActive
                    : styles.detailHeartButtonInactive,
                  pressed && styles.buttonPressed,
                ]}
              >
                <ScaledText
                  style={[
                    styles.detailHeartText,
                    favouriteMealIds.includes(selectedMeal.id)
                      ? styles.detailHeartTextActive
                      : styles.detailHeartTextInactive,
                  ]}
                >
                  ♥{' '}
                  {favouriteMealIds.includes(selectedMeal.id)
                    ? 'Saved'
                    : 'Add to favourites'}
                </ScaledText>
              </Pressable>
              <View style={styles.detailSpacer} />
              <AppButton
                label="Add ingredients to grocery"
                onPress={() => void addSelectedMealToGrocery(selectedMeal)}
              />
              {groceryFeedback ? (
                <View style={styles.groceryFeedback}>
                  <ScaledText style={styles.groceryFeedbackText}>
                    ✓ {groceryFeedback}
                  </ScaledText>
                </View>
              ) : null}
              <ScaledText style={styles.detailDescription}>
                {selectedMeal.description}
              </ScaledText>

              <View style={styles.detailBadgeRow}>
                <View style={styles.detailBadge}>
                  <ScaledText style={styles.detailBadgeText}>
                    {selectedMeal.meal_time}
                  </ScaledText>
                </View>
                <View style={styles.detailBadge}>
                  <ScaledText style={styles.detailBadgeText}>
                    {selectedMeal.time_minutes} min
                  </ScaledText>
                </View>
              </View>

              <View style={styles.detailRow}>
                <ScaledText style={styles.detailLabel}>Salt level</ScaledText>
                <ScaledText style={styles.detailValue}>
                  {selectedMeal.salt_level.toUpperCase()}
                </ScaledText>
              </View>
              <View style={styles.detailRow}>
                <ScaledText style={styles.detailLabel}>Meal style</ScaledText>
                <ScaledText style={styles.detailValue}>
                  {selectedMeal.diet_type === 'vegetarian'
                    ? 'Vegetarian'
                    : 'Non-vegetarian'}
                </ScaledText>
              </View>

              <ScaledText style={styles.detailSectionTitle}>Cooking tip</ScaledText>
              <View style={styles.cookingTipCard}>
                <ScaledText style={styles.cookingTipText}>
                  {selectedMeal.cooking_tip}
                </ScaledText>
              </View>
              <ScaledText style={styles.detailSectionTitle}>Ingredients</ScaledText>
              {selectedMeal.ingredients
                ? selectedMeal.ingredients.split(',').map((ingredient) => (
                    <View
                      key={ingredient.trim()}
                      style={styles.ingredientRow}
                    >
                      <View style={styles.ingredientBullet} />
                      <ScaledText style={styles.ingredientText}>
                        {ingredient.trim()}
                      </ScaledText>
                    </View>
                  ))
                : (
                    <ScaledText style={styles.detailDescription}>
                      Ingredients not listed
                    </ScaledText>
                  )}
              <ScaledText style={styles.detailSectionTitle}>Cooking steps</ScaledText>
              {(selectedMeal.cooking_steps || '').split('|').map(
                (step, index) => (
                  <View key={`${index}-${step}`} style={styles.stepRow}>
                    <View style={styles.stepNumber}>
                      <ScaledText style={styles.stepNumberText}>{index + 1}</ScaledText>
                    </View>
                    <ScaledText style={styles.stepText}>{step}</ScaledText>
                  </View>
                ),
              )}
            </Card>
          </View>
        );
      }

      const normalizedSearch = search.trim().toLowerCase();
      const filteredMeals = meals.filter((meal) => {
        const searchableText =
          `${meal.name} ${meal.description} ${meal.cooking_tip} ${meal.ingredients} ${meal.meal_type} ${meal.salt_level} ${meal.diet_type}`
            .toLowerCase();
        const matchesSearch =
          normalizedSearch.length === 0 ||
          searchableText.includes(normalizedSearch);
        const matchesFilter =
          mealFilter === 'all' ||
          (mealFilter === 'vegetarian'
            ? meal.diet_type === 'vegetarian'
            : meal.meal_type === mealFilter);
        return matchesSearch && matchesFilter;
      });

      return (
        <View>
          <ScaledText style={styles.screenTitle}>Meals</ScaledText>
          <ScaledText style={styles.screenSubtitle}>Choose a meal for today</ScaledText>
          <AppInput
            label="Find a meal"
            value={search}
            onChangeText={setSearch}
            placeholder="Try oats or banana"
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {([
              ['all', 'All'],
              ['breakfast', 'Breakfast'],
              ['lunch', 'Lunch'],
              ['dinner', 'Dinner'],
              ['snack', 'Snack'],
              ['vegetarian', 'Veg only'],
            ] as [MealFilter, string][]).map(([filter, label]) => {
              const isActive = mealFilter === filter;
              return (
                <Pressable
                  key={filter}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => setMealFilter(filter)}
                  style={[
                    styles.filterChip,
                    isActive && styles.filterChipActive,
                  ]}
                >
                  <ScaledText
                    style={[
                      styles.filterChipText,
                      isActive && styles.filterChipTextActive,
                    ]}
                  >
                    {label}
                  </ScaledText>
                </Pressable>
              );
            })}
          </ScrollView>
          {isLoadingMeals ? (
            <Card>
              <ScaledText style={styles.statusTitle}>Loading local meals...</ScaledText>
              <ScaledText style={styles.statusText}>
                Reading saved meals on this device.
              </ScaledText>
            </Card>
          ) : (
            <>
              {mealError ? (
                <Card>
                  <ScaledText style={styles.statusTitle}>Using saved local meals</ScaledText>
                  <ScaledText style={styles.statusText}>{mealError}</ScaledText>
                  <View style={styles.statusButton}>
                    <AppButton label="Try again" onPress={() => void loadMeals()} />
                  </View>
                </Card>
              ) : null}
              {filteredMeals.length === 0 ? (
            <Card>
              <ScaledText style={styles.statusTitle}>No meals found</ScaledText>
              <ScaledText style={styles.statusText}>
                Try a different meal name or clear the search.
              </ScaledText>
            </Card>
              ) : (
                filteredMeals.map((meal) => (
                  <MealCard
                    key={meal.id}
                    title={meal.name}
                    time={`${meal.meal_time} · ${meal.time_minutes} min`}
                    detail={`${meal.meal_type} · ${meal.salt_level} salt · ${meal.diet_type}`}
                    onPress={() => {
                      setActiveTab('meals');
                      setSelectedMeal(meal);
                    }}
                    isFavourite={favouriteMealIds.includes(meal.id)}
                    onToggleFavourite={() => void toggleMealFavourite(meal.id)}
                    accent={
                      meal.meal_type === 'breakfast'
                        ? '#F2A900'
                        : meal.meal_type === 'lunch'
                          ? '#16825D'
                          : meal.meal_type === 'dinner'
                            ? '#3B82F6'
                            : '#8B5CF6'
                    }
                  />
                ))
              )}
            </>
          )}
        </View>
      );
    }

    if (activeTab === 'favourites') {
      const favouriteMeals = meals.filter((meal) =>
        favouriteMealIds.includes(meal.id),
      );
      if (selectedMeal && favouriteMealIds.includes(selectedMeal.id)) {
        return (
          <View>
            <AppButton
              label="← Back to favourites"
              variant="secondary"
              onPress={() => setSelectedMeal(null)}
            />
            <View style={styles.detailSpacer} />
            <Card>
              <ScaledText style={styles.detailType}>
                {selectedMeal.meal_type.toUpperCase()}
              </ScaledText>
              <ScaledText style={styles.detailTitle}>{selectedMeal.name}</ScaledText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${selectedMeal.name} from favourites`}
                accessibilityState={{ selected: true }}
                onPress={() => void toggleMealFavourite(selectedMeal.id)}
                style={({ pressed }) => [
                  styles.detailHeartButton,
                  styles.detailHeartButtonActive,
                  pressed && styles.buttonPressed,
                ]}
              >
                <ScaledText
                  style={[
                    styles.detailHeartText,
                    styles.detailHeartTextActive,
                  ]}
                >
                  ♥ Saved
                </ScaledText>
              </Pressable>
              <View style={styles.detailSpacer} />
              <AppButton
                label="Add ingredients to grocery"
                onPress={() => void addSelectedMealToGrocery(selectedMeal)}
              />
              {groceryFeedback ? (
                <View style={styles.groceryFeedback}>
                  <ScaledText style={styles.groceryFeedbackText}>
                    ✓ {groceryFeedback}
                  </ScaledText>
                </View>
              ) : null}
              <ScaledText style={styles.detailDescription}>
                {selectedMeal.description}
              </ScaledText>
              <View style={styles.detailBadgeRow}>
                <View style={styles.detailBadge}>
                  <ScaledText style={styles.detailBadgeText}>
                    {selectedMeal.meal_time}
                  </ScaledText>
                </View>
                <View style={styles.detailBadge}>
                  <ScaledText style={styles.detailBadgeText}>
                    {selectedMeal.time_minutes} min
                  </ScaledText>
                </View>
              </View>
              <View style={styles.detailRow}>
                <ScaledText style={styles.detailLabel}>Salt level</ScaledText>
                <ScaledText style={styles.detailValue}>
                  {selectedMeal.salt_level.toUpperCase()}
                </ScaledText>
              </View>
              <View style={styles.detailRow}>
                <ScaledText style={styles.detailLabel}>Meal style</ScaledText>
                <ScaledText style={styles.detailValue}>
                  {selectedMeal.diet_type === 'vegetarian'
                    ? 'Vegetarian'
                    : 'Non-vegetarian'}
                </ScaledText>
              </View>
              <ScaledText style={styles.detailSectionTitle}>Cooking tip</ScaledText>
              <View style={styles.cookingTipCard}>
                <ScaledText style={styles.cookingTipText}>
                  {selectedMeal.cooking_tip}
                </ScaledText>
              </View>
            </Card>
          </View>
        );
      }

      return (
        <View>
          <ScaledText style={styles.screenTitle}>Favourites</ScaledText>
          <ScaledText style={styles.screenSubtitle}>Meals you enjoy</ScaledText>
          {favouriteMeals.length === 0 ? (
            <Card>
              <ScaledText style={styles.statusTitle}>No favourites yet</ScaledText>
              <ScaledText style={styles.statusText}>
                Open a meal and tap the heart to save it here.
              </ScaledText>
              <View style={styles.statusButton}>
                <AppButton
                  label="Browse meals"
                  onPress={() => {
                    setSelectedMeal(null);
                    setActiveTab('meals');
                  }}
                />
              </View>
            </Card>
          ) : (
            favouriteMeals.map((meal) => (
              <MealCard
                key={meal.id}
                title={meal.name}
                time={`${meal.meal_time} · ${meal.time_minutes} min`}
                detail={`${meal.meal_type} · ${meal.salt_level} salt · ${meal.diet_type}`}
                onPress={() => setSelectedMeal(meal)}
                isFavourite
                onToggleFavourite={() => void toggleMealFavourite(meal.id)}
                accent={
                  meal.meal_type === 'breakfast'
                    ? '#F2A900'
                    : meal.meal_type === 'lunch'
                      ? '#16825D'
                      : meal.meal_type === 'dinner'
                        ? '#3B82F6'
                        : '#8B5CF6'
                }
              />
            ))
          )}
        </View>
      );
    }

    if (activeTab === 'grocery') {
      const sortedGroceryItems = [...groceryItems].sort(
        (left, right) =>
          left.is_checked - right.is_checked ||
          left.name.localeCompare(right.name),
      );
      const purchasedCount = sortedGroceryItems.filter(
        (item) => item.is_checked === 1,
      ).length;

      return (
        <View>
          <ScaledText style={styles.screenTitle}>Grocery list</ScaledText>
          <ScaledText style={styles.screenSubtitle}>
            {purchasedCount === 0
              ? 'Ready to shop'
              : `${purchasedCount} purchased`}
          </ScaledText>
          <View style={styles.shareGroceryRow}>
            <AppButton
              label="Share grocery list"
              onPress={() => void sharePendingGroceryItems()}
            />
          </View>
          {shareFeedback ? (
            <View style={styles.shareFeedback}>
              <ScaledText style={styles.shareFeedbackText}>{shareFeedback}</ScaledText>
            </View>
          ) : null}
          {purchasedCount > 0 ? (
            <View style={styles.clearPurchasedRow}>
              <AppButton
                label="Clear purchased"
                variant="secondary"
                onPress={() => clearPurchasedItems(purchasedCount)}
              />
            </View>
          ) : null}
          {showClearConfirmation ? (
            <Card>
              <ScaledText style={styles.statusTitle}>Clear purchased items?</ScaledText>
              <ScaledText style={styles.statusText}>
                Remove {purchasedCount} purchased item
                {purchasedCount === 1 ? '' : 's'}? Pending items will stay.
              </ScaledText>
              <View style={styles.confirmationButtons}>
                <AppButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setShowClearConfirmation(false)}
                />
                <View style={styles.confirmationSpacer} />
                <AppButton
                  label="Clear"
                  onPress={async () => {
                    const removedCount =
                      await clearPurchasedGroceryItems(authUserId);
                    await refreshGroceryItems();
                    setShowClearConfirmation(false);
                    setGroceryFeedback(
                      `${removedCount} purchased item${removedCount === 1 ? '' : 's'} cleared`,
                    );
                  }}
                />
              </View>
            </Card>
          ) : null}
          <Card>
            <ScaledText style={styles.cardTitle}>Add an item</ScaledText>
            <View style={styles.manualInputRow}>
              <View style={styles.manualNameInput}>
                <ScaledText style={styles.inputLabel}>Item name</ScaledText>
                <TextInput
                  accessibilityLabel="Item name"
                  value={manualItemName}
                  onChangeText={(text) => {
                    setManualItemName(text);
                    if (text.trim()) {
                      setManualItemError(null);
                    }
                  }}
                  placeholder="Example: Apples"
                  placeholderTextColor="#686868"
                  style={[
                    styles.input,
                    manualItemError ? styles.inputError : null,
                    extraLargeText
                      ? { fontSize: 25, lineHeight: 32 }
                      : null,
                  ]}
                />
              </View>
              <View style={styles.manualQuantityInput}>
                <ScaledText style={styles.inputLabel}>Quantity</ScaledText>
                <TextInput
                  accessibilityLabel="Quantity"
                  value={manualItemQuantity}
                  onChangeText={setManualItemQuantity}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor="#686868"
                  style={[
                    styles.input,
                    extraLargeText
                      ? { fontSize: 25, lineHeight: 32 }
                      : null,
                  ]}
                />
              </View>
            </View>
            {manualItemError ? (
              <ScaledText style={styles.validationText}>{manualItemError}</ScaledText>
            ) : null}
            {groceryFeedback ? (
              <ScaledText style={styles.manualFeedbackText}>
                ✓ {groceryFeedback}
              </ScaledText>
            ) : null}
            <View style={styles.manualAddButton}>
              <AppButton
                label="Add item"
                onPress={() => void addManualItem()}
              />
            </View>
          </Card>
          {groceryItems.length === 0 ? (
            <Card>
              <ScaledText style={styles.statusTitle}>Grocery list is empty</ScaledText>
              <ScaledText style={styles.statusText}>
                Open a meal detail and add its ingredients.
              </ScaledText>
            </Card>
          ) : (
            sortedGroceryItems.map((item) => (
              <Card key={item.id}>
                <View style={styles.groceryRow}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={
                      item.is_checked
                        ? `Mark ${item.name} as needed`
                        : `Mark ${item.name} as bought`
                    }
                    accessibilityState={{ checked: item.is_checked === 1 }}
                    onPress={async () => {
                      await toggleGroceryItem(item.id, authUserId);
                      await refreshGroceryItems();
                    }}
                    style={[
                      styles.checkBox,
                      item.is_checked === 1 && styles.checkBoxChecked,
                    ]}
                  >
                    {item.is_checked === 1 ? (
                      <ScaledText style={styles.checkMark}>✓</ScaledText>
                    ) : null}
                  </Pressable>
                  <View style={styles.groceryTextGroup}>
                    <ScaledText
                      style={[
                        styles.groceryText,
                        item.is_checked === 1 && styles.groceryTextChecked,
                      ]}
                    >
                      {item.name}
                    </ScaledText>
                    <ScaledText style={styles.groceryQuantity}>
                      Quantity: {item.quantity}
                    </ScaledText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${item.name}`}
                    onPress={async () => {
                      await deleteGroceryItem(item.id, authUserId);
                      await refreshGroceryItems();
                    }}
                    style={({ pressed }) => [
                      styles.deleteGroceryButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <ScaledText style={styles.deleteGroceryButtonText}>Delete</ScaledText>
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </View>
      );
    }

    if (activeTab === 'settings') {
      return (
        <View>
          <ScaledText style={styles.screenTitle}>Settings</ScaledText>
          <ScaledText style={styles.screenSubtitle}>Make Lowspark easier to use</ScaledText>
          <Card>
            <View style={styles.settingToggleRow}>
              <View style={styles.settingToggleText}>
                <ScaledText style={styles.settingTitle}>Extra large text</ScaledText>
                <ScaledText style={styles.settingDetail}>
                  {extraLargeText
                    ? 'Extra large text is on'
                    : 'Extra large text is off'}
                </ScaledText>
              </View>
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Extra large text"
                accessibilityState={{ checked: extraLargeText }}
                onPress={() => void toggleExtraLargeText()}
                style={[
                  styles.textSizeSwitch,
                  extraLargeText && styles.textSizeSwitchActive,
                ]}
              >
                <View
                  style={[
                    styles.textSizeSwitchKnob,
                    extraLargeText && styles.textSizeSwitchKnobActive,
                  ]}
                />
              </Pressable>
            </View>
          </Card>
          <Card>
            <ScaledText style={styles.settingTitle}>Medical disclaimer</ScaledText>
            <ScaledText style={styles.settingDetail}>
              Lowspark provides general meal ideas only. It does not replace
              advice from a doctor or dietitian. Ask your healthcare provider
              before changing diet for a medical condition.
            </ScaledText>
          </Card>
          <Card>
            <ScaledText style={styles.settingTitle}>App version</ScaledText>
            <ScaledText style={styles.settingDetail}>1.0.0</ScaledText>
          </Card>
          <Card>
            <ScaledText style={styles.settingTitle}>Account</ScaledText>
            <ScaledText style={styles.settingDetail}>
              {isLoggedIn
                ? `Signed in${authUserEmail ? `: ${authUserEmail}` : ''}`
                : 'Guest mode — SQLite data stays on this device'}
            </ScaledText>
            {syncResult ? (
              <ScaledText style={styles.settingDetail}>
                {syncResult.online
                  ? `${syncResult.synced} synced · ${syncResult.failed} failed · ${syncResult.migrated} migrated`
                  : 'Offline — pending changes stay safe'}
              </ScaledText>
            ) : null}
            {isLoggedIn ? (
              <View style={styles.accountButton}>
                <AppButton
                  label="Logout"
                  variant="secondary"
                  onPress={() => void logout()}
                />
              </View>
            ) : authMode ? (
              <View style={styles.authForm}>
                <TextInput
                  accessibilityLabel="Email"
                  value={authEmail}
                  onChangeText={setAuthEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="Email"
                  placeholderTextColor="#686868"
                  style={[styles.input, extraLargeText
                    ? { fontSize: 25, lineHeight: 32 }
                    : null]}
                />
                <View style={styles.authInputSpacer} />
                <TextInput
                  accessibilityLabel="Password"
                  value={authPassword}
                  onChangeText={setAuthPassword}
                  secureTextEntry
                  placeholder="Password"
                  placeholderTextColor="#686868"
                  style={[styles.input, extraLargeText
                    ? { fontSize: 25, lineHeight: 32 }
                    : null]}
                />
                {authMessage ? (
                  <ScaledText style={styles.authMessage}>
                    {authMessage}
                  </ScaledText>
                ) : null}
                <View style={styles.accountButton}>
                  <AppButton
                    label={authMode === 'register' ? 'Register' : 'Login'}
                    onPress={() => void submitAuth()}
                  />
                </View>
                <View style={styles.authInputSpacer} />
                <AppButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => {
                    setAuthMode(null);
                    setAuthMessage(null);
                  }}
                />
              </View>
            ) : (
              <View style={styles.authActions}>
                <AppButton
                  label="Login"
                  onPress={() => {
                    setAuthMode('login');
                    setAuthMessage(null);
                  }}
                />
                <View style={styles.authInputSpacer} />
                <AppButton
                  label="Register"
                  variant="secondary"
                  onPress={() => {
                    setAuthMode('register');
                    setAuthMessage(null);
                  }}
                />
                <View style={styles.authInputSpacer} />
                <AppButton
                  label="Continue as guest"
                  variant="secondary"
                  onPress={() => void continueAsGuest()}
                />
              </View>
            )}
            {!authMode && authMessage ? (
              <ScaledText style={styles.authMessage}>
                {authMessage}
              </ScaledText>
            ) : null}
          </Card>
        </View>
      );
    }

    return (
      <View>
        <View style={styles.header}>
          <View>
            <ScaledText style={styles.eyebrow}>GOOD MORNING</ScaledText>
            <ScaledText style={styles.title}>Welcome back</ScaledText>
          </View>
          <View style={styles.profileButton}>
            <ScaledText style={styles.profileText}>M</ScaledText>
          </View>
        </View>

        <Card>
          <ScaledText style={styles.cardTitle}>Today's low-salt tip</ScaledText>
          <ScaledText style={styles.cardText}>
            Use herbs, lemon, garlic, or pepper to add flavour without extra salt.
          </ScaledText>
        </Card>

        <View style={styles.sectionHeader}>
          <ScaledText style={styles.sectionTitle}>Meal types</ScaledText>
        </View>

        <View style={styles.mealTypeGrid}>
          {[
            { label: 'Breakfast', icon: '☀', accent: '#F2A900' },
            { label: 'Lunch', icon: '◫', accent: '#16825D' },
            { label: 'Dinner', icon: '◒', accent: '#3B82F6' },
            { label: 'Snack', icon: '●', accent: '#8B5CF6' },
          ].map((mealType) => (
            <Pressable
              key={mealType.label}
              accessibilityRole="button"
              accessibilityLabel={`View ${mealType.label} meals`}
              onPress={() => setActiveTab('meals')}
              style={({ pressed }) => [
                styles.mealTypeCard,
                { borderTopColor: mealType.accent },
                pressed && styles.buttonPressed,
              ]}
            >
              <ScaledText style={[styles.mealTypeIcon, { color: mealType.accent }]}>
                {mealType.icon}
              </ScaledText>
              <ScaledText style={styles.mealTypeLabel}>{mealType.label}</ScaledText>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <ScaledText style={styles.sectionTitle}>Suggested for you</ScaledText>
        </View>

        {[
          meals.find((meal) => meal.meal_type === 'breakfast'),
          meals.find((meal) => meal.meal_type === 'lunch'),
          meals.find((meal) => meal.meal_type === 'dinner'),
        ].filter((meal): meal is Meal => Boolean(meal)).map((meal) => (
          <MealCard
            key={meal.id}
            title={meal.name}
            time={`${meal.meal_time} · ${meal.time_minutes} min`}
            detail={`${meal.cooking_tip} Salt: ${meal.salt_level}.`}
            onPress={() => {
              setActiveTab('meals');
              setSelectedMeal(meal);
            }}
            isFavourite={favouriteMealIds.includes(meal.id)}
            onToggleFavourite={() => void toggleMealFavourite(meal.id)}
            accent={
              meal.meal_type === 'breakfast'
                ? '#F2A900'
                : meal.meal_type === 'lunch'
                  ? '#16825D'
                  : '#3B82F6'
            }
          />
        ))}

        <Card>
          <ScaledText style={styles.disclaimerTitle}>Medical note</ScaledText>
          <ScaledText style={styles.disclaimerText}>
            This app offers general meal ideas and is not medical advice.
            Check with your doctor or dietitian for advice for your health needs.
          </ScaledText>
        </Card>
      </View>
    );
  };

  return (
    <TextScaleContext.Provider
      value={extraLargeText && preferencesLoaded ? 1.25 : 1}
    >
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {renderContent()}
        </ScrollView>
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: isActive }}
                onPress={() => setActiveTab(tab.id)}
                style={({ pressed }) => [
                  styles.tabItem,
                  isActive && styles.tabItemActive,
                  pressed && styles.tabItemPressed,
                ]}
              >
                <ScaledText
                  style={[styles.tabIcon, isActive && styles.tabIconActive]}
                >
                  {tab.icon}
                </ScaledText>
                <ScaledText
                  style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                >
                  {tab.label}
                </ScaledText>
              </Pressable>
            );
          })}
        </View>
        <StatusBar style="dark" />
      </View>
    </TextScaleContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7F5',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  eyebrow: {
    color: '#4F6258',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    color: '#15251D',
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  profileButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#15251D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: {
    color: '#15251D',
    fontSize: 26,
    fontWeight: '800',
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#D7E1DB',
    padding: 22,
    marginBottom: 18,
  },
  heartButton: {
    position: 'absolute',
    right: 12,
    top: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    borderColor: '#086A43',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartButtonActive: {
    backgroundColor: '#086A43',
  },
  heartButtonText: {
    color: '#086A43',
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
  },
  heartButtonTextActive: {
    color: '#FFFFFF',
  },
  cardTitle: {
    color: '#15251D',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
  },
  cardText: {
    color: '#404C45',
    fontSize: 18,
    lineHeight: 27,
    marginTop: 8,
  },
  buttonRow: {
    gap: 12,
    marginTop: 20,
  },
  button: {
    minHeight: 60,
    borderRadius: 14,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonPrimary: {
    backgroundColor: '#086A43',
    borderColor: '#086A43',
  },
  buttonSecondary: {
    backgroundColor: '#FFFFFF',
    borderColor: '#086A43',
  },
  buttonPressed: {
    opacity: 0.82,
  },
  buttonText: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  buttonTextPrimary: {
    color: '#FFFFFF',
  },
  buttonTextSecondary: {
    color: '#086A43',
  },
  inputGroup: {
    marginTop: 6,
    marginBottom: 24,
  },
  inputLabel: {
    color: '#15251D',
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  input: {
    minHeight: 62,
    borderWidth: 3,
    borderColor: '#15251D',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    color: '#15251D',
    fontSize: 20,
    paddingHorizontal: 18,
  },
  inputError: {
    borderColor: '#B42318',
  },
  manualInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 12,
  },
  manualNameInput: {
    flex: 2,
  },
  manualQuantityInput: {
    flex: 1,
    minWidth: 110,
  },
  validationText: {
    color: '#B42318',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  manualFeedbackText: {
    color: '#086A43',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    marginTop: 10,
  },
  manualAddButton: {
    marginTop: 12,
  },
  clearPurchasedRow: {
    marginBottom: 18,
  },
  shareGroceryRow: {
    marginBottom: 12,
  },
  shareFeedback: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#DDEEE6',
    justifyContent: 'center',
    marginBottom: 18,
    paddingHorizontal: 14,
  },
  shareFeedbackText: {
    color: '#086A43',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  confirmationButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  confirmationSpacer: {
    width: 12,
  },
  filterRow: {
    gap: 10,
    paddingBottom: 18,
  },
  filterChip: {
    minHeight: 50,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#086A43',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  filterChipActive: {
    backgroundColor: '#086A43',
  },
  filterChipText: {
    color: '#086A43',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#15251D',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
  },
  sectionCount: {
    color: '#4F6258',
    fontSize: 18,
    fontWeight: '700',
  },
  mealAccent: {
    height: 12,
    marginHorizontal: -22,
    marginTop: -22,
    marginBottom: 18,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  mealContent: {
    width: '100%',
  },
  mealTime: {
    color: '#086A43',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  mealTitle: {
    color: '#15251D',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
  },
  mealDetail: {
    color: '#4B5650',
    fontSize: 18,
    lineHeight: 26,
    marginTop: 5,
  },
  statusTitle: {
    color: '#15251D',
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '800',
  },
  statusText: {
    color: '#404C45',
    fontSize: 19,
    lineHeight: 28,
    marginTop: 8,
  },
  statusButton: {
    marginTop: 18,
  },
  detailSpacer: {
    height: 18,
  },
  groceryFeedback: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#DDEEE6',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
  },
  groceryFeedbackText: {
    color: '#086A43',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  detailType: {
    color: '#086A43',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  detailTitle: {
    color: '#15251D',
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    marginTop: 6,
  },
  detailHeartButton: {
    minHeight: 58,
    borderRadius: 14,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  detailHeartButtonActive: {
    backgroundColor: '#086A43',
    borderColor: '#086A43',
  },
  detailHeartButtonInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#086A43',
  },
  detailHeartText: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
  },
  detailHeartTextActive: {
    color: '#FFFFFF',
  },
  detailHeartTextInactive: {
    color: '#086A43',
  },
  detailDescription: {
    color: '#404C45',
    fontSize: 19,
    lineHeight: 28,
    marginTop: 10,
  },
  detailBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
  },
  detailBadge: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#DDEEE6',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  detailBadgeText: {
    color: '#086A43',
    fontSize: 17,
    fontWeight: '800',
  },
  detailRow: {
    minHeight: 58,
    borderTopWidth: 2,
    borderTopColor: '#D7E1DB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  detailLabel: {
    color: '#4B5650',
    fontSize: 18,
    fontWeight: '700',
  },
  detailValue: {
    color: '#15251D',
    fontSize: 18,
    fontWeight: '800',
  },
  detailSectionTitle: {
    color: '#15251D',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginTop: 18,
  },
  cookingTipCard: {
    backgroundColor: '#FFF4C7',
    borderWidth: 3,
    borderColor: '#F2A900',
    borderRadius: 16,
    padding: 18,
    marginTop: 10,
  },
  cookingTipText: {
    color: '#15251D',
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '800',
  },
  ingredientRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#D7E1DB',
  },
  ingredientBullet: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#086A43',
    marginRight: 12,
  },
  ingredientText: {
    color: '#15251D',
    flex: 1,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
  },
  stepNumber: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#086A43',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stepNumberText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  stepText: {
    color: '#15251D',
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700',
  },
  mealTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  mealTypeCard: {
    width: '48%',
    minHeight: 118,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderLeftColor: '#D7E1DB',
    borderRightColor: '#D7E1DB',
    borderBottomColor: '#D7E1DB',
    borderTopWidth: 8,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  mealTypeIcon: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
  },
  mealTypeLabel: {
    color: '#15251D',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  disclaimerTitle: {
    color: '#15251D',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  disclaimerText: {
    color: '#4B5650',
    fontSize: 17,
    lineHeight: 25,
    marginTop: 6,
  },
  screenTitle: {
    color: '#15251D',
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    marginBottom: 4,
  },
  screenSubtitle: {
    color: '#4F6258',
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '700',
    marginBottom: 24,
  },
  groceryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#086A43',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  checkBoxChecked: {
    backgroundColor: '#086A43',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  groceryText: {
    color: '#15251D',
    flexShrink: 1,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
  },
  groceryTextChecked: {
    textDecorationLine: 'line-through',
    color: '#686868',
  },
  groceryTextGroup: {
    flex: 1,
  },
  groceryQuantity: {
    color: '#4F6258',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    marginTop: 3,
  },
  deleteGroceryButton: {
    minWidth: 82,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#B42318',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    paddingHorizontal: 8,
  },
  deleteGroceryButtonText: {
    color: '#B42318',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  settingTitle: {
    color: '#15251D',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
  },
  settingDetail: {
    color: '#086A43',
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  settingToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingToggleText: {
    flex: 1,
    paddingRight: 16,
  },
  textSizeSwitch: {
    width: 84,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#686868',
    backgroundColor: '#D7E1DB',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  textSizeSwitchActive: {
    borderColor: '#086A43',
    backgroundColor: '#086A43',
  },
  textSizeSwitchKnob: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
  },
  textSizeSwitchKnobActive: {
    alignSelf: 'flex-end',
  },
  accountButton: {
    marginTop: 18,
  },
  authActions: {
    marginTop: 18,
  },
  authForm: {
    marginTop: 18,
  },
  authInputSpacer: {
    height: 12,
  },
  authMessage: {
    color: '#086A43',
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
    marginTop: 12,
  },
  tabBar: {
    minHeight: 96,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 3,
    borderTopColor: '#15251D',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabItem: {
    flex: 1,
    minWidth: 64,
    minHeight: 76,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  tabItemActive: {
    backgroundColor: '#DDEEE6',
  },
  tabItemPressed: {
    opacity: 0.75,
  },
  tabIcon: {
    color: '#4F6258',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  tabIconActive: {
    color: '#086A43',
  },
  tabLabel: {
    color: '#4F6258',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  tabLabelActive: {
    color: '#086A43',
  },
});
