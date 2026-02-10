import { useState, useEffect } from 'react';
import { X, AlertTriangle, Check, ExternalLink, Shield, Info } from 'lucide-react';
import { useAllergens } from '../context/AllergenContext';

export default function AllergenModal({ isOpen, onClose }) {
  const {
    allergenList,
    userAllergens,
    hasSetAllergens,
    loading,
    resources,
    updateUserAllergens,
    clearUserAllergens
  } = useAllergens();

  const [selectedAllergens, setSelectedAllergens] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Initialize selection from user's current allergens
  useEffect(() => {
    if (isOpen) {
      setSelectedAllergens([...userAllergens]);
      setShowSuccess(false);
    }
  }, [isOpen, userAllergens]);

  if (!isOpen) return null;

  const toggleAllergen = (allergenId) => {
    setSelectedAllergens(prev => 
      prev.includes(allergenId)
        ? prev.filter(id => id !== allergenId)
        : [...prev, allergenId]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await updateUserAllergens(selectedAllergens);
    setSaving(false);
    
    if (result.success) {
      setShowSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    const result = await clearUserAllergens();
    setSaving(false);
    
    if (result.success) {
      setSelectedAllergens([]);
      setShowSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const hasChanges = JSON.stringify([...selectedAllergens].sort()) !== 
                     JSON.stringify([...userAllergens].sort());

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-orange-500 to-red-500 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-white" />
                <h2 className="text-xl font-bold text-white">Allergen Preferences</h2>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-orange-100 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <p className="text-orange-100 text-sm mt-1">
              Select any allergens you need to avoid
            </p>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            {/* Info Banner */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex gap-3">
                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">FDA Major Food Allergens</p>
                  <p>These are the 9 major allergens recognized by the FDA. 
                     Menu items containing your selected allergens will be flagged.</p>
                </div>
              </div>
            </div>

            {/* Allergen Selection Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allergenList.map((allergen) => {
                const isSelected = selectedAllergens.includes(allergen.id);
                return (
                  <button
                    key={allergen.id}
                    onClick={() => toggleAllergen(allergen.id)}
                    className={`
                      relative flex items-start gap-3 p-4 rounded-lg border-2 transition-all text-left
                      ${isSelected 
                        ? 'border-red-500 bg-red-50' 
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                      }
                    `}
                  >
                    {/* Checkbox */}
                    <div className={`
                      flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5
                      ${isSelected 
                        ? 'bg-red-500 border-red-500' 
                        : 'border-gray-300'
                      }
                    `}>
                      {isSelected && <Check className="h-3 w-3 text-white" />}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium ${isSelected ? 'text-red-700' : 'text-gray-900'}`}>
                        {allergen.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                        {allergen.description}
                      </p>
                    </div>

                    {/* Warning indicator when selected */}
                    {isSelected && (
                      <AlertTriangle className="absolute top-2 right-2 h-4 w-4 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Summary */}
            {selectedAllergens.length > 0 && (
              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-800">
                      You've selected {selectedAllergens.length} allergen{selectedAllergens.length !== 1 ? 's' : ''}:
                    </p>
                    <p className="text-sm text-amber-700 mt-1">
                      {selectedAllergens.map(id => 
                        allergenList.find(a => a.id === id)?.name || id
                      ).join(', ')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Resources Links */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600 mb-2">Learn more about food allergens:</p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={resources.fda}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                >
                  <ExternalLink className="h-3 w-3" />
                  FDA Guidelines
                </a>
                <a
                  href={resources.fsa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                >
                  <ExternalLink className="h-3 w-3" />
                  FSA (UK) Resources
                </a>
              </div>
            </div>

            {/* Success Message */}
            {showSuccess && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-700">
                  <Check className="h-5 w-5" />
                  <span className="font-medium">Allergen preferences saved successfully!</span>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex items-center justify-between gap-3">
            {hasSetAllergens && (
              <button
                onClick={handleClear}
                disabled={saving}
                className="text-sm text-gray-600 hover:text-red-600 transition-colors"
              >
                Clear All
              </button>
            )}
            <div className="flex gap-3 ml-auto">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || loading || !hasChanges}
                className={`
                  px-6 py-2 rounded-lg font-medium transition-all
                  ${hasChanges && !saving
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }
                `}
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
