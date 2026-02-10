import { useState } from 'react';
import { Star, ThumbsUp, ThumbsDown, X, Plus, Minus, ShoppingCart, TrendingUp, Sparkles, AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAllergens } from '../context/AllergenContext';
import { recommendationsAPI } from '../api';
import toast from 'react-hot-toast';

/**
 * RecommendationCard - Display a single recommended item with feedback options
 */
export function RecommendationCard({ item, onFeedback, showFeedback = true, compact = false }) {
  const { addItem, items = [], updateQuantity } = useCart();
  const { checkItemAllergens, hasSetAllergens, userAllergens = [] } = useAllergens();
  const [feedbackGiven, setFeedbackGiven] = useState(null);
  
  // Find if this item is in cart and get quantity
  const cartItem = items?.find(i => i.menuItem?.id === item.id);
  const quantity = cartItem ? cartItem.quantity : 0;
  const allergenCheck = checkItemAllergens ? checkItemAllergens(item.allergens || []) : { isSafe: true, conflictingAllergens: [] };
  const hasAllergenWarning = hasSetAllergens && userAllergens.length > 0 && !allergenCheck.isSafe;

  const handleFeedback = async (type) => {
    try {
      await recommendationsAPI.submitFeedback({
        menu_item_id: item.id,
        feedback_type: type,
        source: 'recommendation'
      });
      setFeedbackGiven(type);
      onFeedback?.(item.id, type);
      toast.success(type === 'like' ? 'Thanks for the feedback!' : 'Got it, we\'ll show you less like this');
    } catch (error) {
      toast.error('Failed to save feedback');
    }
  };

  const handleAddToCart = () => {
    if (hasAllergenWarning) {
      const confirm = window.confirm(
        `This item contains allergens you've flagged: ${allergenCheck.conflictingAllergens.join(', ')}. Add anyway?`
      );
      if (!confirm) return;
    }
    addItem(item);
    // Record that user ordered from recommendation
    recommendationsAPI.submitFeedback({
      menu_item_id: item.id,
      feedback_type: 'ordered',
      source: 'recommendation'
    }).catch(() => {});
  };

  const handleUpdateQuantity = (newQty) => {
    if (cartItem) {
      updateQuantity(cartItem.id, newQty);
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-primary-300 transition-colors">
        <div className="text-3xl flex-shrink-0">
          {item.image_url || '🍽️'}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 truncate">{item.name}</h4>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-primary-600 font-semibold">${item.price?.toFixed(2)}</span>
            {item.average_rating > 0 && (
              <span className="flex items-center text-yellow-500">
                <Star className="w-3 h-3 fill-current" />
                <span className="ml-0.5 text-gray-600">{item.average_rating.toFixed(1)}</span>
              </span>
            )}
          </div>
        </div>
        <button
          onClick={handleAddToCart}
          className="p-2 bg-primary-100 text-primary-600 rounded-full hover:bg-primary-200 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      {/* Image/emoji area */}
      <div className="relative h-40 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center">
        <span className="text-6xl">{item.image_url || '🍽️'}</span>
        
        {/* Recommendation badge */}
        {item.recommendation_type && (
          <div className="absolute top-2 left-2">
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              item.recommendation_type === 'content_based' ? 'bg-blue-100 text-blue-700' :
              item.recommendation_type === 'collaborative' ? 'bg-purple-100 text-purple-700' :
              item.recommendation_type === 'popular' ? 'bg-yellow-100 text-yellow-700' :
              'bg-green-100 text-green-700'
            }`}>
              {item.recommendation_type === 'content_based' && <Sparkles className="w-3 h-3" />}
              {item.recommendation_type === 'collaborative' && <ThumbsUp className="w-3 h-3" />}
              {item.recommendation_type === 'popular' && <TrendingUp className="w-3 h-3" />}
              {item.recommendation_type === 'discovery' && <Star className="w-3 h-3" />}
              {item.recommendation_type === 'content_based' ? 'For You' :
               item.recommendation_type === 'collaborative' ? 'Others Loved' :
               item.recommendation_type === 'popular' ? 'Popular' : 'Try Something New'}
            </span>
          </div>
        )}

        {/* Allergen warning badge */}
        {hasAllergenWarning && (
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
              <AlertTriangle className="w-3 h-3" />
              Allergen
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-gray-900 line-clamp-1">{item.name}</h3>
          <span className="text-primary-600 font-bold">${item.price?.toFixed(2)}</span>
        </div>
        
        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{item.description}</p>

        {/* Rating and stats */}
        <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
          {item.average_rating > 0 && (
            <span className="flex items-center">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="ml-1">{item.average_rating.toFixed(1)}</span>
              {item.rating_count > 0 && (
                <span className="text-gray-400 ml-1">({item.rating_count})</span>
              )}
            </span>
          )}
          {item.times_ordered > 0 && (
            <span className="text-gray-400">
              {item.times_ordered} orders
            </span>
          )}
        </div>

        {/* Add to cart */}
        <div className="flex items-center gap-2">
          {quantity === 0 ? (
            <button
              onClick={handleAddToCart}
              className="flex-1 btn btn-primary py-2"
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Add to Cart
            </button>
          ) : (
            <div className="flex-1 flex items-center justify-center gap-3 bg-gray-100 rounded-lg py-2">
              <button
                onClick={() => handleUpdateQuantity(quantity - 1)}
                className="p-1 rounded-full hover:bg-gray-200"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-medium w-8 text-center">{quantity}</span>
              <button
                onClick={() => handleUpdateQuantity(quantity + 1)}
                className="p-1 rounded-full hover:bg-gray-200"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Feedback buttons */}
        {showFeedback && !feedbackGiven && (
          <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400">Helpful?</span>
            <button
              onClick={() => handleFeedback('like')}
              className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors"
              title="Like this suggestion"
            >
              <ThumbsUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleFeedback('dislike')}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
              title="Not for me"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleFeedback('not_interested')}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              title="Hide this item"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {feedbackGiven && (
          <div className="text-center mt-3 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400">Thanks for your feedback!</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * RatingStars - Interactive star rating component
 */
export function RatingStars({ rating, onRate, size = 'md', readonly = false }) {
  const [hoverRating, setHoverRating] = useState(0);

  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onRate?.(star)}
          onMouseEnter={() => !readonly && setHoverRating(star)}
          onMouseLeave={() => setHoverRating(0)}
          className={`${readonly ? 'cursor-default' : 'cursor-pointer'} transition-colors`}
        >
          <Star
            className={`${sizes[size]} ${
              star <= (hoverRating || rating)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

/**
 * RatingModal - Modal to rate an item after ordering
 */
export function RatingModal({ item, orderId, onClose, onRated }) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await recommendationsAPI.rateItem({
        menu_item_id: item.id,
        rating,
        review: review.trim() || undefined,
        order_id: orderId
      });
      toast.success('Rating submitted!');
      onRated?.(data);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Rate Your Order</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center mb-6">
          <span className="text-4xl mb-2 block">{item.image_url || '🍽️'}</span>
          <h4 className="font-medium text-gray-900">{item.name}</h4>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex justify-center mb-4">
            <RatingStars rating={rating} onRate={setRating} size="lg" />
          </div>

          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="Share your thoughts (optional)"
            rows={3}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
          />

          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={submitting || rating === 0}
              className="flex-1 btn btn-primary disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RecommendationCard;
