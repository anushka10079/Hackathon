import { useState, useEffect } from 'react';
import { menuAPI } from '../../api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, X, Save, Eye, EyeOff, Search } from 'lucide-react';

export default function MenuManagement() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingItem, setEditingItem] = useState(null);
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [catRes, itemsRes] = await Promise.all([
        menuAPI.getCategories(),
        menuAPI.getAllItems()
      ]);
      setCategories(catRes.data.categories);
      setItems(itemsRes.data.items);
    } catch (error) {
      toast.error('Failed to load menu data');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesCategory = !selectedCategory || item.category_id === selectedCategory;
    const matchesSearch = !searchQuery || 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Item CRUD
  const openItemModal = (item = null) => {
    setEditingItem(item || {
      name: '',
      description: '',
      price: '',
      category_id: categories[0]?.id || '',
      is_vegetarian: false,
      is_vegan: false,
      is_gluten_free: false,
      spice_level: 0,
      prep_time_minutes: 15,
      calories: '',
      is_available: true,
    });
    setShowItemModal(true);
  };

  const saveItem = async () => {
    if (!editingItem.name || !editingItem.price || !editingItem.category_id) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSaving(true);
      const data = {
        ...editingItem,
        price: parseFloat(editingItem.price),
        calories: editingItem.calories ? parseInt(editingItem.calories) : null,
      };

      if (editingItem.id) {
        await menuAPI.updateItem(editingItem.id, data);
        toast.success('Item updated');
      } else {
        await menuAPI.createItem(data);
        toast.success('Item created');
      }

      setShowItemModal(false);
      setEditingItem(null);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      await menuAPI.deleteItem(id);
      toast.success('Item deleted');
      loadData();
    } catch (error) {
      toast.error('Failed to delete item');
    }
  };

  const toggleItemAvailability = async (item) => {
    try {
      await menuAPI.updateItem(item.id, { is_available: !item.is_available });
      toast.success(item.is_available ? 'Item hidden' : 'Item visible');
      loadData();
    } catch (error) {
      toast.error('Failed to update item');
    }
  };

  // Category CRUD
  const openCategoryModal = (category = null) => {
    setEditingCategory(category || { name: '', description: '' });
    setShowCategoryModal(true);
  };

  const saveCategory = async () => {
    if (!editingCategory.name) {
      toast.error('Category name is required');
      return;
    }

    try {
      setSaving(true);
      if (editingCategory.id) {
        await menuAPI.updateCategory(editingCategory.id, editingCategory);
        toast.success('Category updated');
      } else {
        await menuAPI.createCategory(editingCategory);
        toast.success('Category created');
      }

      setShowCategoryModal(false);
      setEditingCategory(null);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm('Are you sure? This will also delete all items in this category.')) return;

    try {
      await menuAPI.deleteCategory(id);
      toast.success('Category deleted');
      if (selectedCategory === id) setSelectedCategory(null);
      loadData();
    } catch (error) {
      toast.error('Failed to delete category');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={() => openCategoryModal()} className="btn-outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Category
          </button>
          <button onClick={() => openItemModal()} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Add Item
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`badge whitespace-nowrap px-4 py-2 cursor-pointer ${
            !selectedCategory ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'
          }`}
        >
          All Items
        </button>
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center">
            <button
              onClick={() => setSelectedCategory(cat.id)}
              className={`badge whitespace-nowrap px-4 py-2 cursor-pointer ${
                selectedCategory === cat.id ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {cat.name}
            </button>
            <button
              onClick={() => openCategoryModal(cat)}
              className="ml-1 p-1 hover:bg-gray-200 rounded"
            >
              <Edit2 className="w-3 h-3 text-gray-500" />
            </button>
          </div>
        ))}
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-500">No items found. Add your first menu item!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map(item => (
            <div key={item.id} className={`card overflow-hidden ${!item.is_available ? 'opacity-60' : ''}`}>
              <div className="h-32 bg-gradient-to-br from-primary-100 to-primary-50 flex items-center justify-center text-4xl relative">
                🍽️
                {!item.is_available && (
                  <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center">
                    <span className="badge bg-gray-900 text-white">Hidden</span>
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 line-clamp-1">{item.name}</h3>
                  <span className="font-bold text-primary-600">${parseFloat(item.price).toFixed(2)}</span>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2 mb-3">{item.description || 'No description'}</p>
                <div className="flex items-center gap-1">
                  {item.is_vegetarian === 1 && <span className="badge bg-green-100 text-green-700 text-xs">V</span>}
                  {item.is_vegan === 1 && <span className="badge bg-green-100 text-green-700 text-xs">VG</span>}
                  {item.is_gluten_free === 1 && <span className="badge bg-amber-100 text-amber-700 text-xs">GF</span>}
                </div>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                  <button
                    onClick={() => toggleItemAvailability(item)}
                    className="btn-ghost text-sm py-1 flex-1"
                    title={item.is_available ? 'Hide item' : 'Show item'}
                  >
                    {item.is_available ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => openItemModal(item)}
                    className="btn-ghost text-sm py-1 flex-1"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="btn-ghost text-sm py-1 flex-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Item Modal */}
      {showItemModal && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowItemModal(false)}>
          <div 
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="font-semibold text-xl text-gray-900">
                {editingItem.id ? 'Edit Item' : 'Add New Item'}
              </h2>
              <button onClick={() => setShowItemModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="input"
                  placeholder="Item name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="input resize-none"
                  rows={3}
                  placeholder="Item description"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingItem.price}
                    onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                    className="input"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    value={editingItem.category_id}
                    onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                    className="input"
                  >
                    <option value="">Select category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prep Time (min)</label>
                  <input
                    type="number"
                    min="1"
                    value={editingItem.prep_time_minutes}
                    onChange={(e) => setEditingItem({ ...editingItem, prep_time_minutes: parseInt(e.target.value) })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Calories</label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.calories}
                    onChange={(e) => setEditingItem({ ...editingItem, calories: e.target.value })}
                    className="input"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Spice Level</label>
                <select
                  value={editingItem.spice_level}
                  onChange={(e) => setEditingItem({ ...editingItem, spice_level: parseInt(e.target.value) })}
                  className="input"
                >
                  <option value={0}>Not Spicy</option>
                  <option value={1}>🌶️ Mild</option>
                  <option value={2}>🌶️🌶️ Medium</option>
                  <option value={3}>🌶️🌶️🌶️ Hot</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editingItem.is_vegetarian}
                    onChange={(e) => setEditingItem({ ...editingItem, is_vegetarian: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm">Vegetarian</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editingItem.is_vegan}
                    onChange={(e) => setEditingItem({ ...editingItem, is_vegan: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm">Vegan</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editingItem.is_gluten_free}
                    onChange={(e) => setEditingItem({ ...editingItem, is_gluten_free: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm">Gluten-Free</span>
                </label>
              </div>
            </div>

            <div className="p-6 border-t flex justify-end gap-3">
              <button onClick={() => setShowItemModal(false)} className="btn-outline">
                Cancel
              </button>
              <button onClick={saveItem} disabled={saving} className="btn-primary">
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {showCategoryModal && editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowCategoryModal(false)}>
          <div 
            className="bg-white rounded-2xl w-full max-w-md"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="font-semibold text-xl text-gray-900">
                {editingCategory.id ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button onClick={() => setShowCategoryModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="input"
                  placeholder="Category name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={editingCategory.description || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                  className="input resize-none"
                  rows={2}
                  placeholder="Optional description"
                />
              </div>
            </div>

            <div className="p-6 border-t flex justify-between">
              {editingCategory.id && (
                <button 
                  onClick={() => { deleteCategory(editingCategory.id); setShowCategoryModal(false); }}
                  className="btn text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </button>
              )}
              <div className="flex gap-3 ml-auto">
                <button onClick={() => setShowCategoryModal(false)} className="btn-outline">
                  Cancel
                </button>
                <button onClick={saveCategory} disabled={saving} className="btn-primary">
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
