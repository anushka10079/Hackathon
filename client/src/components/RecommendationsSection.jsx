import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, TrendingUp, ChevronRight, RefreshCw, Loader2 } from 'lucide-react';
import { recommendationsAPI } from '../api';
import { RecommendationCard } from './RecommendationCard';
import { useAuth } from '../context/AuthContext';

/**
 * PersonalizedRecommendations - Shows personalized recommendations for logged-in users
 */
export function PersonalizedRecommendations({ limit = 4, showViewAll = true }) {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRecommendations = async (isRefresh = false) => {
    if (!user) return;
    
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const { data } = await recommendationsAPI.getRecommendations({ limit });
      setRecommendations(data.recommendations || []);
      setError(null);
    } catch (err) {
      setError('Failed to load recommendations');
      console.error('Recommendations error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [user, limit]);

  const handleFeedback = (itemId, type) => {
    if (type === 'dislike' || type === 'not_interested') {
      // Remove item from display
      setRecommendations(prev => prev.filter(item => item.id !== itemId));
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="py-8">
        <div className="flex items-center justify-center gap-2 text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Finding dishes you'll love...</span>
        </div>
      </div>
    );
  }

  if (error || recommendations.length === 0) {
    return null; // Don't show section if no recommendations
  }

  return (
    <section className="py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary-500" />
          <h2 className="text-2xl font-display font-bold text-gray-900">
            Recommended for You
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchRecommendations(true)}
            disabled={refreshing}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            title="Refresh recommendations"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          {showViewAll && (
            <Link
              to="/menu"
              className="flex items-center text-primary-600 font-medium hover:text-primary-700"
            >
              View Menu
              <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {recommendations.map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            onFeedback={handleFeedback}
            showFeedback={true}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * PopularItems - Shows popular items for all users
 */
export function PopularItems({ limit = 4, title = "Popular Dishes", showViewAll = true }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPopular = async () => {
      try {
        const { data } = await recommendationsAPI.getPopular({ limit });
        setItems(data.items || []);
      } catch (err) {
        console.error('Popular items error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPopular();
  }, [limit]);

  if (loading) {
    return (
      <div className="py-8">
        <div className="flex items-center justify-center gap-2 text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading popular dishes...</span>
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-yellow-500" />
          <h2 className="text-2xl font-display font-bold text-gray-900">{title}</h2>
        </div>
        {showViewAll && (
          <Link
            to="/menu"
            className="flex items-center text-primary-600 font-medium hover:text-primary-700"
          >
            View All
            <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            showFeedback={false}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * TrendingItems - Shows trending items
 */
export function TrendingItems({ limit = 6 }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const { data } = await recommendationsAPI.getTrending({ limit });
        setItems(data.items || []);
      } catch (err) {
        console.error('Trending items error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTrending();
  }, [limit]);

  if (loading || items.length === 0) return null;

  return (
    <section className="py-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-orange-500" />
        <h3 className="text-lg font-semibold text-gray-900">Trending Now</h3>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {items.map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            compact={true}
            showFeedback={false}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * MenuRecommendations - Compact recommendations for the menu page
 */
export function MenuRecommendations({ limit = 3, excludeOrdered = true }) {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    const fetchRecs = async () => {
      try {
        const { data } = await recommendationsAPI.getRecommendations({ 
          limit, 
          exclude_ordered: excludeOrdered 
        });
        setRecommendations(data.recommendations || []);
      } catch (err) {
        console.error('Menu recommendations error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecs();
  }, [user, limit, excludeOrdered]);

  if (!user || loading || recommendations.length === 0 || dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-primary-50 to-purple-50 rounded-xl p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary-500" />
          <h3 className="font-semibold text-gray-900">Based on Your Taste</h3>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          Dismiss
        </button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {recommendations.slice(0, 3).map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            compact={true}
            showFeedback={false}
          />
        ))}
      </div>
    </div>
  );
}

export default {
  PersonalizedRecommendations,
  PopularItems,
  TrendingItems,
  MenuRecommendations
};
