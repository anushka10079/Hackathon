import { useState, useEffect } from 'react';
import { menuAPI } from '../api';
import { useCart } from '../context/CartContext';
import { useAllergens } from '../context/AllergenContext';
import toast from 'react-hot-toast';
import { Search, Filter, Leaf, Flame, Clock, Plus, Minus, ShoppingCart, X, Shield, AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react';
import AllergenModal from '../components/AllergenModal';
import { AllergenTags, AllergenWarningBadge, AllergenIndicator } from '../components/AllergenBadge';
import { MenuRecommendations, TrendingItems } from '../components/RecommendationsSection';

export default function Menu() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    vegetarian: false,
    vegan: false,
    glutenFree: false,
  });
  const [selectedItem, setSelectedItem] = useState(null);
  const [customizations, setCustomizations] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showAllergenModal, setShowAllergenModal] = useState(false);
  const [hideUnsafeItems, setHideUnsafeItems] = useState(false);
  const [showAllergenWarning, setShowAllergenWarning] = useState(false);
  
  const { addItem } = useCart();
  const { 
    userAllergens, 
    hasSetAllergens, 
    checkItemAllergens, 
    getAllergenNames,
    getAllergenName
  } = useAllergens();

  useEffect(() => {
    loadMenu();
  }, [selectedCategory, filters]);

  const loadMenu = async () => {
    try {
      setLoading(true);
      const [catRes, itemsRes] = await Promise.all([
        menuAPI.getCategories(),
        menuAPI.getItems({
          category_id: selectedCategory || undefined,
          vegetarian: filters.vegetarian || undefined,
          vegan: filters.vegan || undefined,
          gluten_free: filters.glutenFree || undefined,
        })
      ]);
      setCategories(catRes.data.categories);
      setItems(itemsRes.data.items);
    } catch (error) {
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => {
    // Text search filter
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    
    // Allergen filter - hide items containing user's allergens
    if (hideUnsafeItems && hasSetAllergens && userAllergens.length > 0) {
      const itemAllergens = typeof item.allergens === 'string' 
        ? JSON.parse(item.allergens || '[]') 
        : (item.allergens || []);
      const { isSafe } = checkItemAllergens(itemAllergens);
      if (!isSafe) return false;
    }
    
    return true;
  });

  // Parse allergens for each item
  const processedItems = filteredItems.map(item => ({
    ...item,
    parsedAllergens: typeof item.allergens === 'string' 
      ? JSON.parse(item.allergens || '[]') 
      : (item.allergens || [])
  }));

  const groupedItems = selectedCategory 
    ? { [categories.find(c => c.id === selectedCategory)?.name || 'Items']: processedItems }
    : processedItems.reduce((acc, item) => {
        const cat = item.category_name || 'Other';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(item);
        return acc;
      }, {});

  const openItemModal = (item) => {
    setSelectedItem(item);
    setCustomizations([]);
    setQuantity(1);
    setSpecialInstructions('');
    
    // Check for allergen conflicts and show warning
    if (hasSetAllergens && userAllergens.length > 0) {
      const itemAllergens = item.parsedAllergens || (typeof item.allergens === 'string' 
        ? JSON.parse(item.allergens || '[]') 
        : (item.allergens || []));
      const { isSafe } = checkItemAllergens(itemAllergens);
      setShowAllergenWarning(!isSafe);
    } else {
      setShowAllergenWarning(false);
    }
  };

  const closeItemModal = () => {
    setSelectedItem(null);
    setCustomizations([]);
    setQuantity(1);
    setSpecialInstructions('');
    setShowAllergenWarning(false);
  };

  const handleCustomizationChange = (option, choiceId, isRadio) => {
    if (isRadio) {
      // Remove other choices from this option, add new one
      setCustomizations(prev => {
        const otherChoices = option.choices.map(c => c.id);
        const filtered = prev.filter(id => !otherChoices.includes(id));
        return [...filtered, choiceId];
      });
    } else {
      // Toggle checkbox
      setCustomizations(prev => 
        prev.includes(choiceId) 
          ? prev.filter(id => id !== choiceId)
          : [...prev, choiceId]
      );
    }
  };

  const addToCart = () => {
    addItem(selectedItem, quantity, customizations, specialInstructions);
    toast.success(`${selectedItem.name} added to cart!`);
    closeItemModal();
  };

  const calculateItemPrice = () => {
    if (!selectedItem) return 0;
    let price = selectedItem.price;
    
    if (selectedItem.customizations) {
      for (const option of selectedItem.customizations) {
        for (const choice of option.choices) {
          if (customizations.includes(choice.id)) {
            price += choice.price_modifier || 0;
          }
        }
      }
    }
    
    return price * quantity;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10"
              />
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setFilters(f => ({ ...f, vegetarian: !f.vegetarian }))}
                className={`badge ${filters.vegetarian ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-3 py-1.5`}
              >
                <Leaf className="w-3 h-3 mr-1" />
                Vegetarian
              </button>
              <button
                onClick={() => setFilters(f => ({ ...f, vegan: !f.vegan }))}
                className={`badge ${filters.vegan ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-3 py-1.5`}
              >
                🌱 Vegan
              </button>
              <button
                onClick={() => setFilters(f => ({ ...f, glutenFree: !f.glutenFree }))}
                className={`badge ${filters.glutenFree ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-3 py-1.5`}
              >
                🌾 Gluten-Free
              </button>
              
              {/* Allergen Button */}
              <button
                onClick={() => setShowAllergenModal(true)}
                className={`badge ${hasSetAllergens && userAllergens.length > 0 ? 'bg-red-500 text-white' : 'bg-orange-100 text-orange-700'} cursor-pointer px-3 py-1.5`}
              >
                <Shield className="w-3 h-3 mr-1" />
                {hasSetAllergens && userAllergens.length > 0 
                  ? `${userAllergens.length} Allergen${userAllergens.length !== 1 ? 's' : ''}` 
                  : 'Set Allergens'}
              </button>
              
              {/* Hide Unsafe Items Toggle */}
              {hasSetAllergens && userAllergens.length > 0 && (
                <button
                  onClick={() => setHideUnsafeItems(!hideUnsafeItems)}
                  className={`badge ${hideUnsafeItems ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-3 py-1.5`}
                >
                  <ShieldCheck className="w-3 h-3 mr-1" />
                  {hideUnsafeItems ? 'Showing Safe Only' : 'Show Safe Only'}
                </button>
              )}
            </div>
          </div>
          
          {/* Allergen Info Banner */}
          {hasSetAllergens && userAllergens.length > 0 && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  <span>
                    <strong>Your allergens:</strong> {getAllergenNames(userAllergens).join(', ')}
                  </span>
                </div>
                <button
                  onClick={() => setShowAllergenModal(true)}
                  className="text-sm text-amber-700 hover:text-amber-900 font-medium"
                >
                  Edit
                </button>
              </div>
            </div>
          )}

          {/* Categories */}
          <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`badge whitespace-nowrap ${!selectedCategory ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-4 py-2`}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`badge whitespace-nowrap ${selectedCategory === cat.id ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'} cursor-pointer px-4 py-2`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Personalized Recommendations */}
        <MenuRecommendations limit={3} excludeOrdered={false} />
        
        {/* Trending Items */}
        <TrendingItems limit={6} />

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading menu...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No items found matching your criteria.</p>
          </div>
        ) : (
          Object.entries(groupedItems).map(([categoryName, categoryItems]) => (
            <div key={categoryName} className="mb-10">
              <h2 className="font-display text-2xl font-bold text-gray-900 mb-6">{categoryName}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryItems.map(item => {
                  const itemAllergenCheck = checkItemAllergens(item.parsedAllergens);
                  const hasAllergenConflict = hasSetAllergens && userAllergens.length > 0 && !itemAllergenCheck.isSafe;
                  
                  return (
                  <div 
                    key={item.id} 
                    className={`card hover:shadow-lg transition-shadow cursor-pointer relative ${hasAllergenConflict ? 'ring-2 ring-red-300' : ''}`}
                    onClick={() => openItemModal(item)}
                  >
                    {/* Allergen indicator badge */}
                    {hasSetAllergens && userAllergens.length > 0 && (
                      <div className="absolute top-3 right-3 z-10">
                        {itemAllergenCheck.isSafe ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium shadow-sm">
                            <ShieldCheck className="h-3 w-3" />
                            Safe
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium shadow-sm">
                            <AlertTriangle className="h-3 w-3" />
                            Allergen
                          </span>
                        )}
                      </div>
                    )}
                    
                    <div className="h-40 bg-gradient-to-br from-primary-100 to-primary-50 flex items-center justify-center text-6xl">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        '🍽️'
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">{item.name}</h3>
                        <span className="font-bold text-primary-600">${item.price.toFixed(2)}</span>
                      </div>
                      <p className="text-sm text-gray-500 line-clamp-2 mb-3">{item.description}</p>
                      
                      {/* Allergen Warning */}
                      {hasAllergenConflict && (
                        <div className="mb-2 text-xs text-red-600 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Contains: {getAllergenNames(itemAllergenCheck.conflictingAllergens).join(', ')}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.is_vegetarian === 1 && (
                          <span className="badge bg-green-100 text-green-700 text-xs">
                            <Leaf className="w-3 h-3 mr-1" /> Vegetarian
                          </span>
                        )}
                        {item.spice_level > 0 && (
                          <span className="badge bg-red-100 text-red-700 text-xs">
                            <Flame className="w-3 h-3 mr-1" /> {'🌶️'.repeat(item.spice_level)}
                          </span>
                        )}
                        <span className="badge bg-gray-100 text-gray-600 text-xs">
                          <Clock className="w-3 h-3 mr-1" /> {item.prep_time_minutes} min
                        </span>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={closeItemModal}>
          <div 
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Image */}
            <div className="h-48 bg-gradient-to-br from-primary-100 to-primary-50 flex items-center justify-center text-8xl relative">
              {selectedItem.image_url ? (
                <img src={selectedItem.image_url} alt={selectedItem.name} className="w-full h-full object-cover" />
              ) : (
                '🍽️'
              )}
              <button 
                onClick={closeItemModal}
                className="absolute top-4 right-4 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {/* Allergen Warning */}
              {showAllergenWarning && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-6 w-6 text-red-600 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-800">Allergen Warning</h4>
                      <p className="text-sm text-red-700 mt-1">
                        This item contains allergens you've listed: 
                        <span className="font-semibold">
                          {' '}{getAllergenNames(
                            checkItemAllergens(
                              selectedItem.parsedAllergens || 
                              (typeof selectedItem.allergens === 'string' 
                                ? JSON.parse(selectedItem.allergens || '[]') 
                                : (selectedItem.allergens || []))
                            ).conflictingAllergens
                          ).join(', ')}
                        </span>
                      </p>
                      
                      {/* Alternative suggestions */}
                      {(() => {
                        const categoryItems = processedItems.filter(
                          item => item.category_name === selectedItem.category_name && 
                                  item.id !== selectedItem.id
                        );
                        const safeAlternatives = categoryItems.filter(item => {
                          const { isSafe } = checkItemAllergens(item.parsedAllergens);
                          return isSafe;
                        }).slice(0, 3);
                        
                        if (safeAlternatives.length > 0) {
                          return (
                            <div className="mt-3">
                              <p className="text-sm text-red-700 font-medium mb-2">
                                Safe alternatives in this category:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {safeAlternatives.map(alt => (
                                  <button
                                    key={alt.id}
                                    onClick={() => openItemModal(alt)}
                                    className="text-sm px-3 py-1 bg-white border border-red-200 rounded-full hover:bg-red-100 transition-colors text-red-800"
                                  >
                                    {alt.name} - ${alt.price?.toFixed(2)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Header */}
              <div className="mb-4">
                <h2 className="font-display text-2xl font-bold text-gray-900">{selectedItem.name}</h2>
                <p className="text-gray-500 mt-1">{selectedItem.description}</p>
              </div>
              
              {/* Allergens List */}
              {selectedItem.parsedAllergens && selectedItem.parsedAllergens.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">
                    <strong>Contains:</strong> {getAllergenNames(selectedItem.parsedAllergens).join(', ')}
                  </p>
                </div>
              )}

              {/* Badges */}
              <div className="flex items-center gap-2 flex-wrap mb-6">
                {selectedItem.is_vegetarian === 1 && <span className="badge-success">Vegetarian</span>}
                {selectedItem.is_vegan === 1 && <span className="badge-success">Vegan</span>}
                {selectedItem.is_gluten_free === 1 && <span className="badge-warning">Gluten-Free</span>}
                {selectedItem.calories && <span className="badge bg-gray-100 text-gray-600">{selectedItem.calories} cal</span>}
                {hasSetAllergens && userAllergens.length > 0 && !showAllergenWarning && (
                  <span className="badge bg-green-100 text-green-700">
                    <ShieldCheck className="w-3 h-3 mr-1" /> Safe for you
                  </span>
                )}
              </div>

              {/* Customizations */}
              {selectedItem.customizations?.length > 0 && (
                <div className="space-y-6 mb-6">
                  {selectedItem.customizations.map(option => (
                    <div key={option.id}>
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {option.name}
                        {option.is_required === 1 && <span className="text-red-500 ml-1">*</span>}
                      </h3>
                      <div className="space-y-2">
                        {option.choices.map(choice => (
                          <label key={choice.id} className="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                            <input
                              type={option.type === 'radio' ? 'radio' : 'checkbox'}
                              name={option.id}
                              checked={customizations.includes(choice.id)}
                              onChange={() => handleCustomizationChange(option, choice.id, option.type === 'radio')}
                              className="mr-3"
                            />
                            <span className="flex-1">{choice.name}</span>
                            {choice.price_modifier > 0 && (
                              <span className="text-primary-600 font-medium">+${choice.price_modifier.toFixed(2)}</span>
                            )}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Special Instructions */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Special Instructions (optional)
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Any allergies or special requests?"
                  className="input resize-none"
                  rows={2}
                />
              </div>

              {/* Quantity & Add to Cart */}
              <div className="flex items-center gap-4">
                <div className="flex items-center border rounded-lg">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-3 hover:bg-gray-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-medium">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-3 hover:bg-gray-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button onClick={addToCart} className="btn-primary flex-1 py-3">
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Add to Cart - ${calculateItemPrice().toFixed(2)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Allergen Modal */}
      <AllergenModal 
        isOpen={showAllergenModal} 
        onClose={() => setShowAllergenModal(false)} 
      />
    </div>
  );
}
