import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { allergensAPI } from '../api';
import { useAuth } from './AuthContext';

const AllergenContext = createContext(null);

// FDA Major Food Allergens (Big 9) - fallback if API fails
const DEFAULT_ALLERGEN_LIST = [
  { id: 'milk', name: 'Milk', description: 'Includes dairy products like cheese, butter, yogurt' },
  { id: 'eggs', name: 'Eggs', description: 'Includes products containing eggs' },
  { id: 'fish', name: 'Fish', description: 'Includes all fish species (salmon, tuna, cod, etc.)' },
  { id: 'shellfish', name: 'Shellfish', description: 'Includes shrimp, crab, lobster, and other crustaceans' },
  { id: 'tree_nuts', name: 'Tree Nuts', description: 'Includes almonds, walnuts, cashews, pecans, etc.' },
  { id: 'peanuts', name: 'Peanuts', description: 'Ground nuts/peanuts and peanut products' },
  { id: 'wheat', name: 'Wheat', description: 'Includes bread, pasta, flour-based products' },
  { id: 'soybeans', name: 'Soybeans', description: 'Includes soy sauce, tofu, soy-based products' },
  { id: 'sesame', name: 'Sesame', description: 'Includes sesame seeds, sesame oil, tahini' }
];

export function AllergenProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  
  // List of all available allergens
  const [allergenList, setAllergenList] = useState(DEFAULT_ALLERGEN_LIST);
  
  // User's selected allergens
  const [userAllergens, setUserAllergens] = useState([]);
  
  // Whether user has explicitly set their allergens
  const [hasSetAllergens, setHasSetAllergens] = useState(false);
  
  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Resources links
  const [resources, setResources] = useState({
    fda: 'https://www.fda.gov/food/food-allergies/food-allergen-labeling-and-consumer-protection-act-2004-falcpa',
    fsa: 'https://www.food.gov.uk/safety-hygiene/food-allergy-and-intolerance'
  });

  // Fetch all allergens list
  const fetchAllergenList = useCallback(async () => {
    try {
      const response = await allergensAPI.getAllergens();
      setAllergenList(response.data.allergens || DEFAULT_ALLERGEN_LIST);
      if (response.data.resources) {
        setResources(response.data.resources);
      }
    } catch (err) {
      console.error('Failed to fetch allergen list:', err);
      // Use default list on error
      setAllergenList(DEFAULT_ALLERGEN_LIST);
    }
  }, []);

  // Fetch user's allergen preferences
  const fetchUserAllergens = useCallback(async () => {
    if (!isAuthenticated) {
      // Check localStorage for guest users
      const savedAllergens = localStorage.getItem('guestAllergens');
      if (savedAllergens) {
        try {
          setUserAllergens(JSON.parse(savedAllergens));
          setHasSetAllergens(true);
        } catch {
          setUserAllergens([]);
        }
      }
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await allergensAPI.getUserAllergens();
      setUserAllergens(response.data.userAllergens || []);
      setHasSetAllergens(response.data.hasSetAllergens || false);
    } catch (err) {
      console.error('Failed to fetch user allergens:', err);
      setError('Failed to load your allergen preferences.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Update user's allergens
  const updateUserAllergens = useCallback(async (allergens) => {
    setLoading(true);
    setError(null);
    
    try {
      if (isAuthenticated) {
        await allergensAPI.setUserAllergens(allergens);
      } else {
        // Save to localStorage for guest users
        localStorage.setItem('guestAllergens', JSON.stringify(allergens));
      }
      
      setUserAllergens(allergens);
      setHasSetAllergens(true);
      return { success: true };
    } catch (err) {
      console.error('Failed to update allergens:', err);
      setError('Failed to save your allergen preferences.');
      return { success: false, error: err.response?.data?.error || 'Update failed' };
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Clear user's allergens
  const clearUserAllergens = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (isAuthenticated) {
        await allergensAPI.clearUserAllergens();
      } else {
        localStorage.removeItem('guestAllergens');
      }
      
      setUserAllergens([]);
      setHasSetAllergens(false);
      return { success: true };
    } catch (err) {
      console.error('Failed to clear allergens:', err);
      setError('Failed to clear your allergen preferences.');
      return { success: false, error: err.response?.data?.error || 'Clear failed' };
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Check if an item contains user's allergens
  const checkItemAllergens = useCallback((itemAllergens) => {
    if (!Array.isArray(itemAllergens) || userAllergens.length === 0) {
      return { isSafe: true, conflictingAllergens: [] };
    }
    
    const conflicts = itemAllergens.filter(a => userAllergens.includes(a));
    return {
      isSafe: conflicts.length === 0,
      conflictingAllergens: conflicts
    };
  }, [userAllergens]);

  // Get allergen name by ID
  const getAllergenName = useCallback((allergenId) => {
    const allergen = allergenList.find(a => a.id === allergenId);
    return allergen ? allergen.name : allergenId;
  }, [allergenList]);

  // Get allergen names for a list of IDs
  const getAllergenNames = useCallback((allergenIds) => {
    if (!Array.isArray(allergenIds)) return [];
    return allergenIds.map(id => getAllergenName(id));
  }, [getAllergenName]);

  // Format allergen warning message
  const getWarningMessage = useCallback((conflictingAllergens) => {
    if (conflictingAllergens.length === 0) return null;
    const names = getAllergenNames(conflictingAllergens);
    return `⚠️ Contains allergens: ${names.join(', ')}`;
  }, [getAllergenNames]);

  // Load allergen list on mount
  useEffect(() => {
    fetchAllergenList();
  }, [fetchAllergenList]);

  // Load user allergens when auth state changes
  useEffect(() => {
    fetchUserAllergens();
  }, [fetchUserAllergens, user]);

  const value = {
    // Data
    allergenList,
    userAllergens,
    hasSetAllergens,
    resources,
    
    // State
    loading,
    error,
    
    // Actions
    updateUserAllergens,
    clearUserAllergens,
    refreshUserAllergens: fetchUserAllergens,
    
    // Helpers
    checkItemAllergens,
    getAllergenName,
    getAllergenNames,
    getWarningMessage
  };

  return (
    <AllergenContext.Provider value={value}>
      {children}
    </AllergenContext.Provider>
  );
}

export function useAllergens() {
  const context = useContext(AllergenContext);
  if (!context) {
    throw new Error('useAllergens must be used within an AllergenProvider');
  }
  return context;
}

export default AllergenContext;
