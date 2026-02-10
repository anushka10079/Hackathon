import { AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react';
import { useAllergens } from '../context/AllergenContext';

/**
 * Display allergen tags for a menu item
 */
export function AllergenTags({ allergens, className = '' }) {
  const { getAllergenName } = useAllergens();
  
  if (!allergens || allergens.length === 0) {
    return (
      <span className={`inline-flex items-center gap-1 text-xs text-green-600 ${className}`}>
        <ShieldCheck className="h-3 w-3" />
        No common allergens
      </span>
    );
  }

  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {allergens.map(allergenId => (
        <span
          key={allergenId}
          className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700"
        >
          {getAllergenName(allergenId)}
        </span>
      ))}
    </div>
  );
}

/**
 * Display allergen warning badge when item conflicts with user allergens
 */
export function AllergenWarningBadge({ itemAllergens, showDetails = false, className = '' }) {
  const { userAllergens, checkItemAllergens, getAllergenNames, hasSetAllergens } = useAllergens();
  
  // Don't show warning if user hasn't set allergens
  if (!hasSetAllergens || userAllergens.length === 0) {
    return null;
  }
  
  const { isSafe, conflictingAllergens } = checkItemAllergens(itemAllergens || []);
  
  if (isSafe) {
    return (
      <span className={`inline-flex items-center gap-1 text-xs text-green-600 font-medium ${className}`}>
        <ShieldCheck className="h-4 w-4" />
        Safe for you
      </span>
    );
  }

  const allergenNames = getAllergenNames(conflictingAllergens);

  return (
    <div className={`${className}`}>
      <div className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-md text-xs font-medium">
        <AlertTriangle className="h-4 w-4" />
        <span>Contains your allergens</span>
      </div>
      {showDetails && (
        <p className="text-xs text-red-600 mt-1">
          {allergenNames.join(', ')}
        </p>
      )}
    </div>
  );
}

/**
 * Full allergen warning notification (for modals, cart, checkout)
 */
export function AllergenWarningNotification({ itemAllergens, itemName, alternatives = [], onViewAlternatives }) {
  const { userAllergens, checkItemAllergens, getAllergenNames, hasSetAllergens } = useAllergens();
  
  if (!hasSetAllergens || userAllergens.length === 0) {
    return null;
  }
  
  const { isSafe, conflictingAllergens } = checkItemAllergens(itemAllergens || []);
  
  if (isSafe) return null;

  const allergenNames = getAllergenNames(conflictingAllergens);

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-6 w-6 text-red-600 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-semibold text-red-800">Allergen Warning</h4>
          <p className="text-sm text-red-700 mt-1">
            <strong>{itemName}</strong> contains allergens you've listed: 
            <span className="font-semibold"> {allergenNames.join(', ')}</span>
          </p>
          
          {alternatives && alternatives.length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-red-700 font-medium mb-2">
                Safe alternatives in this category:
              </p>
              <div className="flex flex-wrap gap-2">
                {alternatives.map(alt => (
                  <button
                    key={alt.id}
                    onClick={() => onViewAlternatives?.(alt)}
                    className="text-sm px-3 py-1 bg-white border border-red-200 rounded-full hover:bg-red-100 transition-colors text-red-800"
                  >
                    {alt.name} - ${alt.price?.toFixed(2)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Simple indicator icon for lists
 */
export function AllergenIndicator({ itemAllergens, size = 'sm' }) {
  const { checkItemAllergens, hasSetAllergens, userAllergens } = useAllergens();
  
  if (!hasSetAllergens || userAllergens.length === 0) {
    return null;
  }
  
  const { isSafe } = checkItemAllergens(itemAllergens || []);
  
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6'
  };

  if (isSafe) {
    return <ShieldCheck className={`${sizeClasses[size]} text-green-500`} title="Safe for your allergens" />;
  }

  return <AlertTriangle className={`${sizeClasses[size]} text-red-500`} title="Contains your allergens" />;
}

export default {
  AllergenTags,
  AllergenWarningBadge,
  AllergenWarningNotification,
  AllergenIndicator
};
