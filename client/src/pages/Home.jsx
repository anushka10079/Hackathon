import { Link } from 'react-router-dom';
import { ChefHat, Clock, CreditCard, Truck, Star, ArrowRight } from 'lucide-react';
import { PersonalizedRecommendations, PopularItems } from '../components/RecommendationsSection';
import { useAuth } from '../context/AuthContext';

const features = [
  { icon: ChefHat, title: 'Fresh Ingredients', description: 'We use only the freshest, locally-sourced ingredients' },
  { icon: Clock, title: 'Fast Delivery', description: 'Hot food delivered to your door in 30 minutes or less' },
  { icon: CreditCard, title: 'Secure Payment', description: 'Multiple secure payment options for your convenience' },
  { icon: Truck, title: 'Order Tracking', description: 'Track your order in real-time from kitchen to doorstep' },
];

const popularItems = [
  { name: 'Classic Cheeseburger', price: 13.99, image: '🍔', rating: 4.8 },
  { name: 'Margherita Pizza', price: 14.99, image: '🍕', rating: 4.9 },
  { name: 'Grilled Salmon', price: 24.99, image: '🐟', rating: 4.7 },
  { name: 'Chocolate Lava Cake', price: 8.99, image: '🍫', rating: 4.9 },
];

export default function Home() {
  const { user } = useAuth();
  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-500 to-primary-700 text-white overflow-hidden">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Delicious Food,
              <br />
              <span className="text-yellow-300">Delivered Fast</span>
            </h1>
            <p className="text-lg sm:text-xl text-white/90 mb-8">
              Order your favorite dishes from JustInTime Restaurant. 
              Fresh ingredients, amazing flavors, delivered right to your door.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link 
                to="/menu" 
                className="btn bg-white text-primary-600 hover:bg-gray-100 px-8 py-3 text-lg font-semibold"
              >
                View Menu
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
              <Link 
                to="/register" 
                className="btn border-2 border-white text-white hover:bg-white/10 px-8 py-3 text-lg"
              >
                Sign Up & Order
              </Link>
            </div>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden lg:block">
          <div className="text-[200px] opacity-10 select-none">🍽️</div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Why Choose JustInTime?
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              We're committed to providing you with the best dining experience, whether you're eating in or ordering out.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="text-center p-6">
                  <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-8 h-8 text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600 text-sm">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personalized Recommendations Section (for logged-in users) */}
      {user && (
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <PersonalizedRecommendations limit={4} showViewAll={true} />
          </div>
        </section>
      )}

      {/* Popular Items Section */}
      <section className="py-16 lg:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PopularItems limit={4} title="Popular Dishes" showViewAll={true} />
          
          {/* Fallback static items if API returns empty */}
          {!user && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-12">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                    Customer Favorites
                  </h2>
                  <p className="text-gray-600">Dishes you don't want to miss</p>
                </div>
                <Link 
                  to="/menu" 
                  className="hidden sm:flex items-center text-primary-600 font-medium hover:text-primary-700"
                >
                  View Full Menu
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {popularItems.map((item, index) => (
                  <div key={index} className="card p-6 hover:shadow-lg transition-shadow">
                    <div className="text-6xl mb-4 text-center">{item.image}</div>
                    <h3 className="font-semibold text-lg text-gray-900 mb-1">{item.name}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-primary-600 font-bold">${item.price.toFixed(2)}</span>
                      <div className="flex items-center text-sm text-gray-500">
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 mr-1" />
                        {item.rating}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 text-center sm:hidden">
                <Link to="/menu" className="btn-primary">
                  View Full Menu
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Ready to Order?
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8">
            Join thousands of happy customers who enjoy our delicious food. 
            Sign up today and get 10% off your first order!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/menu" className="btn-primary px-8 py-3 text-lg">
              Browse Menu
            </Link>
            <Link to="/register" className="btn border-2 border-gray-600 text-white hover:bg-gray-800 px-8 py-3 text-lg">
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
