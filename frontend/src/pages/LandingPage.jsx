import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Truck, 
  Shield, 
  Smartphone, 
  BarChart3, 
  FileText, 
  MapPin, 
  Clock, 
  Users,
  ChevronRight,
  CheckCircle2,
  Droplets,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';

const LandingPage = () => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const features = [
    {
      icon: Truck,
      title: 'Route Optimization',
      description: 'Smart route planning to maximize efficiency and reduce fuel costs for your milk hauling operations.'
    },
    {
      icon: FileText,
      title: 'Digital Tickets',
      description: 'Generate professional PDF tickets with all pickup details, weights, and volumes instantly.'
    },
    {
      icon: MapPin,
      title: 'GPS Tracking',
      description: 'Real-time location tracking for all pickups with automatic route documentation.'
    },
    {
      icon: Smartphone,
      title: 'Offline First',
      description: 'Works seamlessly without internet connection. Data syncs automatically when back online.'
    },
    {
      icon: BarChart3,
      title: 'Analytics Dashboard',
      description: 'Comprehensive reports and analytics to track performance and optimize operations.'
    },
    {
      icon: Shield,
      title: 'Compliance Ready',
      description: 'Meet all industry regulations with proper documentation and sample tracking.'
    }
  ];

  const stats = [
    { value: '99.9%', label: 'Uptime' },
    { value: '50K+', label: 'Tickets Generated' },
    { value: '500+', label: 'Active Drivers' },
    { value: '24/7', label: 'Support' }
  ];

  const benefits = [
    'Eliminate paper tickets and manual data entry',
    'Track samples with barcode scanning',
    'Automatic volume calculations from tank readings',
    'Email tickets directly to plants',
    'Complete audit trail for compliance',
    'Multi-hauler and multi-plant support'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-secondary-50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-secondary-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
                <Droplets className="w-6 h-6 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-secondary-900">MilkHaul</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-secondary-600 hover:text-primary-600 transition-colors font-medium">Features</a>
              <a href="#benefits" className="text-secondary-600 hover:text-primary-600 transition-colors font-medium">Benefits</a>
              <a href="#about" className="text-secondary-600 hover:text-primary-600 transition-colors font-medium">About</a>
            </div>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <Link 
                  to={user.role === 'admin' ? '/admin' : '/driver'} 
                  className="btn btn-primary"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost">
                    Sign In
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Get Started
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button 
              className="md:hidden p-2 text-secondary-600 hover:bg-secondary-100 rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-secondary-100 py-4 px-4 space-y-3 animate-fade-in">
            <a href="#features" className="block py-2 text-secondary-600 hover:text-primary-600">Features</a>
            <a href="#benefits" className="block py-2 text-secondary-600 hover:text-primary-600">Benefits</a>
            <a href="#about" className="block py-2 text-secondary-600 hover:text-primary-600">About</a>
            <hr className="my-3 border-secondary-200" />
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/driver'} className="btn btn-primary w-full">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary w-full">Sign In</Link>
                <Link to="/register" className="btn btn-primary w-full">Get Started</Link>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 -left-40 w-96 h-96 bg-primary-400/10 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Hero Content */}
            <div className="text-center lg:text-left animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-full text-sm font-medium mb-6">
                <Truck className="w-4 h-4" />
                Modern Milk Hauling Management
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-secondary-900 leading-tight mb-6">
                Streamline Your
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-primary-700"> Milk Hauling </span>
                Operations
              </h1>
              
              <p className="text-lg sm:text-xl text-secondary-600 mb-8 max-w-xl mx-auto lg:mx-0">
                The complete digital solution for milk haulers. Manage routes, generate tickets, track samples, and stay compliant - all from one powerful platform.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                {user ? (
                  <Link to={user.role === 'admin' ? '/admin' : '/driver'} className="btn btn-primary text-lg px-8 py-3.5">
                    Go to Dashboard
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-primary text-lg px-8 py-3.5">
                      Start Free Trial
                      <ArrowRight className="w-5 h-5" />
                    </Link>
                    <Link to="/login" className="btn btn-secondary text-lg px-8 py-3.5">
                      Sign In
                    </Link>
                  </>
                )}
              </div>

              {/* Trust Indicators */}
              <div className="mt-10 flex items-center gap-6 justify-center lg:justify-start text-secondary-500 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span>Free 14-day trial</span>
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className="relative animate-slide-up">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-secondary-900/20">
                <img 
                  src="/assets/pexels-polina-tankilevitch-3735192.jpg" 
                  alt="Milk hauling truck" 
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary-900/40 to-transparent"></div>
              </div>
              
              {/* Floating Cards */}
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-xl p-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-secondary-900">Ticket Generated</p>
                    <p className="text-sm text-secondary-500">Just now</p>
                  </div>
                </div>
              </div>

              <div className="absolute -top-4 -right-4 bg-white rounded-xl shadow-xl p-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                    <Truck className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-secondary-900">5 Routes Active</p>
                    <p className="text-sm text-secondary-500">Today</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gradient-to-r from-primary-600 to-primary-700 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/assets/pexels-alpography-14194507.jpg')] bg-cover bg-center opacity-10"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <p className="text-4xl lg:text-5xl font-display font-bold text-white mb-2">{stat.value}</p>
                <p className="text-primary-100 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-full text-sm font-medium mb-4">
              Features
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-secondary-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-lg text-secondary-600 max-w-2xl mx-auto">
              Powerful features designed specifically for the milk hauling industry to help you work smarter, not harder.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="group bg-white rounded-2xl p-8 shadow-sm border border-secondary-100 hover:shadow-xl hover:border-primary-200 transition-all duration-300"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary-500/30">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-display font-semibold text-secondary-900 mb-3">{feature.title}</h3>
                <p className="text-secondary-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 lg:py-32 bg-secondary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Image */}
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="/assets/pexels-matvalina-20285567.jpg" 
                  alt="Farm milk collection" 
                  className="w-full h-auto object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -right-6 w-48 h-48 bg-primary-500/20 rounded-full blur-3xl"></div>
            </div>

            {/* Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-full text-sm font-medium mb-4">
                Benefits
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-secondary-900 mb-6">
                Why Choose MilkHaul?
              </h2>
              <p className="text-lg text-secondary-600 mb-8">
                Join hundreds of hauling companies that have transformed their operations with our platform.
              </p>

              <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <span className="text-secondary-700">{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-10">
                <Link to="/register" className="btn btn-primary text-lg px-8 py-3.5">
                  Get Started Today
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Content */}
            <div className="order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-full text-sm font-medium mb-4">
                About Us
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-secondary-900 mb-6">
                Built by Industry Experts
              </h2>
              <p className="text-lg text-secondary-600 mb-6">
                MilkHaul was created by a team that understands the unique challenges of the milk hauling industry. We've combined decades of industry experience with modern technology to create the perfect solution.
              </p>
              <p className="text-lg text-secondary-600 mb-8">
                Our mission is simple: help milk haulers work more efficiently, stay compliant, and focus on what they do best - delivering quality milk from farms to plants.
              </p>

              <div className="grid grid-cols-2 gap-6">
                <div className="bg-secondary-50 rounded-xl p-6">
                  <Clock className="w-8 h-8 text-primary-600 mb-3" />
                  <h4 className="font-display font-semibold text-secondary-900 mb-1">Save Time</h4>
                  <p className="text-sm text-secondary-600">Reduce paperwork by 90%</p>
                </div>
                <div className="bg-secondary-50 rounded-xl p-6">
                  <Users className="w-8 h-8 text-primary-600 mb-3" />
                  <h4 className="font-display font-semibold text-secondary-900 mb-1">Happy Teams</h4>
                  <p className="text-sm text-secondary-600">Drivers love using it</p>
                </div>
              </div>
            </div>

            {/* Image */}
            <div className="order-1 lg:order-2 relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="/assets/pexels-tom-jackson-1238161-27099095.jpg" 
                  alt="Modern dairy farming" 
                  className="w-full h-auto object-cover"
                />
              </div>
              <div className="absolute -top-6 -left-6 w-48 h-48 bg-primary-500/20 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-32 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-white mb-6">
            Ready to Transform Your Operations?
          </h2>
          <p className="text-xl text-primary-100 mb-10 max-w-2xl mx-auto">
            Join the growing number of haulers who are saving time, reducing errors, and improving their bottom line.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/driver'} className="btn bg-white text-primary-700 hover:bg-primary-50 text-lg px-10 py-4">
                Go to Dashboard
                <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn bg-white text-primary-700 hover:bg-primary-50 text-lg px-10 py-4">
                  Start Your Free Trial
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/login" className="btn bg-transparent text-white border-2 border-white/30 hover:bg-white/10 text-lg px-10 py-4">
                  Sign In
                </Link>
              </>
            )}
          </div>

          <p className="mt-6 text-primary-200 text-sm">
            No credit card required • 14-day free trial • Cancel anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary-900 text-secondary-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                  <Droplets className="w-6 h-6 text-white" />
                </div>
                <span className="font-display font-bold text-xl text-white">MilkHaul</span>
              </div>
              <p className="text-secondary-400 max-w-md">
                The modern solution for milk hauling operations. Streamline your workflow, stay compliant, and grow your business.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#benefits" className="hover:text-white transition-colors">Benefits</a></li>
                <li><a href="#about" className="hover:text-white transition-colors">About</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Account</h4>
              <ul className="space-y-2">
                <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors">Create Account</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-secondary-800 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm">© {new Date().getFullYear()} MilkHaul. All rights reserved.</p>
            <div className="flex items-center gap-6 text-sm">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
