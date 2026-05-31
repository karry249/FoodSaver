import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileImage,
  FileText,
  Heart,
  LayoutDashboard,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MessageSquare,
  PackageCheck,
  Phone,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Timer,
  Truck,
  Users,
  Utensils,
  XCircle
} from 'lucide-react';
import {get, post, postForm} from './api/client';
import './style.css';

const categories = ['All', 'Vegetarian', 'Vegan', 'Halal', 'Gluten-Free', 'Desserts', 'Drinks', 'Bakery', 'Meals'];
const orderStatuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'completed', 'cancelled'];
const foodFallback = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80';
const imageLimit = 2 * 1024 * 1024;
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const sopChecks = [
  ['temperature_checked', 'Temperature checked'],
  ['packaging_sealed', 'Packaging sealed'],
  ['allergen_labelled', 'Allergen labelled'],
  ['staff_hygiene_checked', 'Staff hygiene checked'],
  ['expiry_verified', 'Expiry verified']
];

function listingImage(item) {
  return item?.image_file_path || item?.image_url || foodFallback;
}

function pickupSlots(item) {
  const source = item?.available_pickup_slots || item?.pickup_slots || item?.pickup_time || '';
  return String(source).split('||').flatMap((part) => String(part).split(/[\n,]+/)).map((slot) => slot.trim()).filter(Boolean);
}

function impactFromMeals(meals) {
  const count = Number(meals) || 0;
  return {
    meals_saved: count,
    food_waste_kg: (count * 0.45).toFixed(1),
    co2_saved_kg: (count * 1.2).toFixed(1)
  };
}

function listingFormData(form, extra = {}) {
  const data = new FormData();
  Object.entries({...form, ...extra}).forEach(([key, value]) => {
    if (key === 'image_preview') return;
    if (key === 'image_file') {
      if (value) data.append(key, value);
      return;
    }
    data.append(key, value ?? '');
  });
  return data;
}

function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');
  const [browseSearch, setBrowseSearch] = useState('');

  const notify = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3600);
  };

  useEffect(() => {
    get('auth.php?action=me').then((data) => setUser(data.user)).catch(() => {});
  }, []);

  const logout = () => {
    get('auth.php?action=logout').then(() => {
      setUser(null);
      setPage('home');
      notify('Logged out successfully');
    });
  };

  return (
    <>
      <Navbar user={user} setPage={setPage} logout={logout} page={page} />
      {notice && <div className="toast">{notice}</div>}
      <main>
        {page === 'home' && <Home setPage={setPage} setBrowseSearch={setBrowseSearch} />}
        {page === 'browse' && <Browse user={user} notify={notify} setPage={setPage} initialSearch={browseSearch} />}
        {page === 'login' && <Login setUser={setUser} setPage={setPage} notify={notify} />}
        {page === 'register' && <Register setPage={setPage} notify={notify} />}
        {page === 'customer' && <CustomerPortal user={user} notify={notify} setPage={setPage} />}
        {page === 'restaurant' && <RestaurantPortal user={user} notify={notify} setPage={setPage} />}
        {page === 'sop' && <SopPortal user={user} notify={notify} setPage={setPage} />}
        {page === 'admin' && <AdminPortal user={user} notify={notify} />}
        {page === 'contact' && <Contact notify={notify} />}
      </main>
      <Footer />
    </>
  );
}

function Navbar({user, setPage, logout, page}) {
  const navButton = (id, label) => (
    <button className={page === id ? 'active' : ''} onClick={() => setPage(id)}>{label}</button>
  );

  return (
    <nav className="nav">
      <button className="brand" onClick={() => setPage('home')} aria-label="FoodSaver home">
        <Leaf /> <span>FoodSaver</span>
      </button>
      <div className="navlinks">
        {navButton('browse', 'Browse')}
        {user?.role === 'customer' && navButton('customer', 'Customer Portal')}
        {user?.role === 'restaurant' && navButton('restaurant', 'Restaurant Portal')}
        {user?.role === 'restaurant' && navButton('sop', 'Hygiene SOP')}
        {user?.role === 'admin' && navButton('admin', 'Admin')}
        {navButton('contact', 'Contact')}
        {user ? (
          <button className="primary" onClick={logout}><LogOut size={16} /> Logout</button>
        ) : (
          <button className="primary" onClick={() => setPage('login')}>Login</button>
        )}
      </div>
    </nav>
  );
}

function Home({setPage, setBrowseSearch}) {
  const [impact, setImpact] = useState({meals_saved: 0, food_waste_kg: 0, co2_saved_kg: 0});
  const [homeSearch, setHomeSearch] = useState('');
  useEffect(() => {
    get('impact.php').then((data) => setImpact(data.impact)).catch(() => {});
  }, []);
  const submitSearch = (event) => {
    event.preventDefault();
    setBrowseSearch(homeSearch.trim());
    setPage('browse');
  };
  return (
    <>
      <section className="hero">
        <div className="heroCopy">
          <span className="pill"><Sparkles size={15} /> Discounted surplus food platform</span>
          <h1>Save meals before they become waste.</h1>
          <form className="homeSearch" onSubmit={submitSearch}>
            <label className="search">
              <Search size={18} />
              <input placeholder="Search food, restaurants, category or pickup suburb" value={homeSearch} onChange={(event) => setHomeSearch(event.target.value)} />
              {homeSearch && <button type="button" className="clearSearch" onClick={() => setHomeSearch('')} aria-label="Clear search"><XCircle size={16} /></button>}
            </label>
            <button className="primary"><Search size={16} /> Search</button>
          </form>
          <div className="actions">
            <button className="primary big" onClick={() => setPage('browse')}><ShoppingBag size={18} /> Browse Food</button>
            <button className="secondary big" onClick={() => setPage('register')}>Create Account</button>
          </div>
        </div>
        <div className="impactPanel">
          <div>
            <span>Today</span>
            <strong>126</strong>
            <small>meals rescued</small>
          </div>
          <div>
            <span>Avg.</span>
            <strong>58%</strong>
            <small>discount</small>
          </div>
          <div>
            <span>SOP</span>
            <strong>4.8</strong>
            <small>hygiene score</small>
          </div>
        </div>
      </section>

      <section className="grid3">
        <Info icon={<ShoppingBag />} title="Customer Side" text="Browse, filter, reserve, pay and track pickup codes." />
        <Info icon={<Store />} title="Restaurant Side" text="List surplus food, manage reservations and update pickup status." />
        <Info icon={<ShieldCheck />} title="Hygiene SOPs" text="Submit safety checks for temperature, packaging, allergens and expiry." />
      </section>
      <section className="card impactWide">
        <div>
          <span className="eyebrow">Sustainability impact</span>
          <h3><Leaf /> FoodSaver community counter</h3>
        </div>
        <div className="grid3 compactStats">
          <Metric label="Meals saved" value={impact.meals_saved} />
          <Metric label="Food waste reduced" value={`${impact.food_waste_kg}kg`} />
          <Metric label="CO2 saved" value={`${impact.co2_saved_kg}kg`} />
        </div>
      </section>
    </>
  );
}

function Info({icon, title, text}) {
  return (
    <article className="card iconCard">
      {icon}
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function Login({setUser, setPage, notify}) {
  const [form, setForm] = useState({email: '', password: ''});

  const submit = (event) => {
    event.preventDefault();
    post('auth.php?action=login', form)
      .then((data) => {
        setUser(data.user);
        notify(`Welcome ${data.user.name}`);
        setPage(data.user.role === 'restaurant' ? 'restaurant' : data.user.role === 'admin' ? 'admin' : 'customer');
      })
      .catch((error) => notify(error.message));
  };

  return (
    <Form title="Login" submit={submit} variant="login">
      <input placeholder="Email" value={form.email} onChange={(event) => setForm({...form, email: event.target.value})} />
      <input placeholder="Password" type="password" value={form.password} onChange={(event) => setForm({...form, password: event.target.value})} />
      <button className="primary full">Login</button>
    </Form>
  );
}

function Register({setPage, notify}) {
  const [form, setForm] = useState({role: 'customer', name: '', email: '', phone: '', address: '', restaurant_name: '', cuisine: '', password: ''});
  const set = (key, value) => setForm({...form, [key]: value});

  const submit = (event) => {
    event.preventDefault();
    post('auth.php?action=register', form)
      .then(() => {
        notify('Registration successful. Please login.');
        setPage('login');
      })
      .catch((error) => notify(error.message));
  };

  return (
    <Form title="Create Account" submit={submit}>
      <select value={form.role} onChange={(event) => set('role', event.target.value)}>
        <option value="customer">Customer</option>
        <option value="restaurant">Restaurant</option>
      </select>
      <input placeholder="Full name" value={form.name} onChange={(event) => set('name', event.target.value)} />
      <input placeholder="Email" value={form.email} onChange={(event) => set('email', event.target.value)} />
      <input placeholder="Phone" value={form.phone} onChange={(event) => set('phone', event.target.value)} />
      <input placeholder="Address" value={form.address} onChange={(event) => set('address', event.target.value)} />
      {form.role === 'restaurant' && (
        <>
          <input placeholder="Restaurant name" value={form.restaurant_name} onChange={(event) => set('restaurant_name', event.target.value)} />
          <input placeholder="Cuisine" value={form.cuisine} onChange={(event) => set('cuisine', event.target.value)} />
        </>
      )}
      <input placeholder="Password" type="password" value={form.password} onChange={(event) => set('password', event.target.value)} />
      <button className="primary full">Register</button>
    </Form>
  );
}

function Form({title, submit, children, variant = ''}) {
  return (
    <section className={variant ? `formWrap ${variant}Backdrop` : 'formWrap'}>
      <form className="form" onSubmit={submit}>
        <h2>{title}</h2>
        {children}
      </form>
    </section>
  );
}

function Browse({user, notify, setPage, initialSearch = ''}) {
  const [items, setItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [query, setQuery] = useState(initialSearch);
  const [category, setCategory] = useState('All');
  const [quantities, setQuantities] = useState({});
  const [selectedSlots, setSelectedSlots] = useState({});
  const [favourites, setFavourites] = useState([]);
  const [concerns, setConcerns] = useState({});

  const load = (search = query) => {
    const favouriteRequest = user?.role === 'customer' ? get('favourites.php') : Promise.resolve({favourites: []});
    const searchParam = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
    Promise.all([get(`listings.php${searchParam}`), get('reviews.php'), favouriteRequest])
      .then(([listingData, reviewData, favouriteData]) => {
        setItems(listingData.listings);
        setReviews(reviewData.reviews);
        setFavourites(favouriteData.favourites || []);
      })
      .catch((error) => notify(error.message));
  };
  useEffect(() => { setQuery(initialSearch); }, [initialSearch]);
  useEffect(() => {
    const timer = setTimeout(() => load(query), 180);
    return () => clearTimeout(timer);
  }, [query, user?.id]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const haystack = `${item.title} ${item.category} ${item.restaurant_name} ${item.description} ${item.pickup_time} ${item.available_pickup_slots || ''} ${item.restaurant_address || ''} ${item.cuisine || ''}`.toLowerCase();
      const matchesQuery = haystack.includes(query.toLowerCase());
      const matchesCategory = category === 'All' || item.category === category;
      const isVisible = item.status !== 'sold_out' && Number(item.quantity) > 0;
      return matchesQuery && matchesCategory && isVisible;
    });
  }, [items, query, category]);

  const restaurantMatches = useMemo(() => {
    if (!query.trim()) return [];
    const grouped = new Map();
    filtered.forEach((item) => {
      const key = item.restaurant_name;
      if (!grouped.has(key)) {
        grouped.set(key, {
          name: item.restaurant_name,
          email: item.restaurant_email,
          phone: item.restaurant_phone,
          address: item.restaurant_address,
          rating: item.hygiene_rating,
          availability: item.availability_status || 'open',
          listings: []
        });
      }
      grouped.get(key).listings.push(item);
    });
    return Array.from(grouped.values());
  }, [filtered, query]);

  const clearSearch = () => {
    setQuery('');
    setCategory('All');
  };

  const reserve = (item) => {
    if (!user) {
      notify('Please login as a customer first');
      setPage('login');
      return;
    }
    const quantity = Number(quantities[item.id] || 1);
    const slots = pickupSlots(item);
    const pickup_slot = selectedSlots[item.id] || slots[0] || item.pickup_time;
    if (!pickup_slot) {
      notify('Please select a pickup slot first');
      return;
    }
    if (item.availability_status && item.availability_status !== 'open') {
      notify('This restaurant is not accepting reservations right now');
      return;
    }
    post('reservations.php', {listing_id: item.id, quantity, pickup_slot})
      .then((data) => {
        notify(Number(item.is_donation) ? `Donation reserved for ${pickup_slot}. Pickup code: ${data.reservation_code}` : `Reserved for ${pickup_slot}. Pickup code: ${data.reservation_code}`);
        load();
      })
      .catch((error) => notify(error.message));
  };

  const toggleFavourite = (item) => {
    if (!user) {
      notify('Please login as a customer first');
      setPage('login');
      return;
    }
    const saved = favourites.some((fav) => Number(fav.id) === Number(item.id));
    post('favourites.php', {listing_id: item.id, action: saved ? 'remove' : 'add'})
      .then(() => {
        notify(saved ? 'Removed from favourites' : 'Item added to favourites');
        load();
      })
      .catch((error) => notify(error.message));
  };

  const reportConcern = (item) => {
    if (!user) {
      notify('Please login before reporting a hygiene concern');
      setPage('login');
      return;
    }
    post('sop.php', {action: 'report', listing_id: item.id, concern: concerns[item.id] || ''})
      .then(() => {
        notify('Hygiene concern sent to admin');
        setConcerns({...concerns, [item.id]: ''});
        load();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <section>
      <div className="sectionHead">
        <div>
          <span className="eyebrow">Customer marketplace</span>
          <h2>Browse Discounted Food</h2>
        </div>
        <div className="filters">
          <label className="search">
            <Search size={18} />
            <input placeholder="Search restaurant, food, category, suburb or description" value={query} onChange={(event) => setQuery(event.target.value)} />
            {query && <button type="button" className="clearSearch" onClick={clearSearch} aria-label="Clear search"><XCircle size={16} /></button>}
          </label>
          <label className="selectLine"><SlidersHorizontal size={18} /><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((name) => <option key={name}>{name}</option>)}</select></label>
        </div>
      </div>

      {restaurantMatches.length > 0 && (
        <div className="restaurantSearchGrid">
          {restaurantMatches.map((restaurant) => (
            <article className="card restaurantResult" key={restaurant.name}>
              <div className="rowBetween">
                <h3><Store /> {restaurant.name}</h3>
                <Status value={restaurant.availability} />
              </div>
              <p>{restaurant.address || 'Pickup suburb not listed'} / Rating {restaurant.rating}</p>
              <p>{restaurant.phone || 'No phone listed'} / {restaurant.email || 'No email listed'}</p>
              <div className="miniChecks">
                {restaurant.listings.map((item) => <span className="done" key={item.id}>{item.title}</span>)}
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="foodGrid">
        {filtered.map((item) => (
          <article className="foodCard" key={item.id}>
            <img src={listingImage(item)} alt="" />
            <div className="foodBody">
              <div className="rowBetween">
                <span className="pill small">{item.category}</span>
                <div className="badgeCluster">
                  {Number(item.is_donation) === 1 && <span className="status status-donation">Donation</span>}
                  <Status value={item.availability_status || 'open'} />
                  <Status value={item.status} />
                </div>
              </div>
              <h3>{item.title}</h3>
              <ReviewSummary reviews={reviews.filter((review) => Number(review.listing_id) === Number(item.id))} />
              <p>{item.description}</p>
              <p className="muted"><Store size={15} /> {item.restaurant_name} / Hygiene {item.hygiene_rating}</p>
              <HygieneCard item={item} />
              <div className="price"><del>${item.original_price}</del><b>${item.discounted_price}</b></div>
              <div className="pickup"><Truck size={16} /> Qty {item.quantity} / Pickup {item.pickup_time}</div>
              <label className="selectLine slotSelect"><Timer size={16} /><select value={selectedSlots[item.id] || pickupSlots(item)[0] || ''} onChange={(event) => setSelectedSlots({...selectedSlots, [item.id]: event.target.value})}>
                {pickupSlots(item).map((slot) => <option key={slot}>{slot}</option>)}
              </select></label>
              {user?.role === 'customer' && (
                <div className="concernBox">
                  <input placeholder="Report hygiene concern" value={concerns[item.id] || ''} onChange={(event) => setConcerns({...concerns, [item.id]: event.target.value})} />
                  <button className="secondary" onClick={() => reportConcern(item)}><AlertTriangle size={14} /> Report</button>
                </div>
              )}
              <div className="reserveLine">
                <input type="number" min="1" max={item.quantity} value={quantities[item.id] || 1} onChange={(event) => setQuantities({...quantities, [item.id]: event.target.value})} />
                <button className="secondary iconOnly" type="button" onClick={() => toggleFavourite(item)} aria-label="Toggle favourite">
                  <Heart size={17} className={favourites.some((fav) => Number(fav.id) === Number(item.id)) ? 'filledHeart' : ''} />
                </button>
                <button className="primary full" disabled={item.status !== 'available' || Number(item.quantity) < 1 || item.availability_status !== 'open'} onClick={() => reserve(item)}>
                  {Number(item.is_donation) === 1 ? 'Reserve Free Pickup' : 'Reserve'}
                </button>
              </div>
              <ReviewList reviews={reviews.filter((review) => Number(review.listing_id) === Number(item.id)).slice(0, 2)} compact />
              {user?.role === 'customer' && <ReviewForm listingId={item.id} notify={notify} onSaved={load} compact />}
            </div>
          </article>
        ))}
      </div>
      {filtered.length === 0 && <Empty title="No matching food found" text="Try a different search or category." />}
    </section>
  );
}

function CustomerPortal({user, notify, setPage}) {
  const [reservations, setReservations] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dashboardQuery, setDashboardQuery] = useState('');
  const [paying, setPaying] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [paymentNotice, setPaymentNotice] = useState(null);

  const load = () => {
    get('reservations.php').then((data) => setReservations(data.reservations)).catch((error) => notify(error.message));
    get('favourites.php').then((data) => setFavourites(data.favourites || [])).catch(() => {});
    get('notifications.php').then((data) => setNotifications(data.notifications || [])).catch(() => {});
  };
  useEffect(() => { if (user) load(); }, [user]);

  const dashboardHaystack = (item) => `${item.title || ''} ${item.restaurant_name || ''} ${item.category || ''} ${item.pickup_slot || ''} ${item.reservation_code || ''} ${item.order_status || ''} ${item.payment_status || ''}`.toLowerCase();
  const filteredReservations = useMemo(() => reservations.filter((item) => dashboardHaystack(item).includes(dashboardQuery.toLowerCase())), [reservations, dashboardQuery]);
  const filteredFavourites = useMemo(() => favourites.filter((item) => dashboardHaystack(item).includes(dashboardQuery.toLowerCase())), [favourites, dashboardQuery]);

  if (!user || user.role !== 'customer') return <Access setPage={setPage} />;

  return (
    <section>
      <PortalHead icon={<LayoutDashboard />} eyebrow="Customer side" title="Customer Portal" />
      <div className="dashboardSearch">
        <label className="search">
          <Search size={18} />
          <input placeholder="Search your orders, favourites, restaurants or pickup slots" value={dashboardQuery} onChange={(event) => setDashboardQuery(event.target.value)} />
          {dashboardQuery && <button type="button" className="clearSearch" onClick={() => setDashboardQuery('')} aria-label="Clear dashboard search"><XCircle size={16} /></button>}
        </label>
      </div>
      <div className="grid3 compactStats">
        <Metric label="Reservations" value={filteredReservations.length} />
        <Metric label="Paid orders" value={filteredReservations.filter((item) => item.payment_status === 'paid').length} />
        <Metric label="Ready pickups" value={filteredReservations.filter((item) => item.order_status === 'ready_for_pickup' || item.pickup_status === 'ready').length} />
        <Metric label="Meals saved" value={filteredReservations.filter((item) => ['paid', 'refunded'].includes(item.payment_status) || Number(item.is_donation)).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} />
      </div>
      <SustainabilityCards impact={impactFromMeals(filteredReservations.filter((item) => item.payment_status === 'paid' || Number(item.is_donation)).reduce((sum, item) => sum + Number(item.quantity || 0), 0))} />
      <NotificationsPanel notifications={notifications} />
      <div className="card adminRecords">
        <h3><Heart /> My Favourites</h3>
        <div className="listingList">
          {filteredFavourites.length === 0 && <p className="hint">No saved favourites yet.</p>}
          {filteredFavourites.map((item) => (
            <div className="listingRow" key={item.favourite_id}>
              <img className="listingThumb" src={listingImage(item)} alt="" />
              <div>
                <b>{item.title}</b>
                <span>{item.restaurant_name} / {item.category} / ${item.discounted_price}</span>
              </div>
              <button className="secondary" onClick={() => post('favourites.php', {listing_id: item.id, action: 'remove'}).then(load).catch((error) => notify(error.message))}>Remove</button>
            </div>
          ))}
        </div>
      </div>
      <div className="tableBox">
        <table>
          <thead><tr><th>Food</th><th>Restaurant</th><th>Code</th><th>Slot</th><th>Total</th><th>Payment</th><th>Order Status</th><th>Action</th></tr></thead>
          <tbody>
            {filteredReservations.map((item) => (
              <tr key={item.id}>
                <td>{item.title}</td>
                <td>{item.restaurant_name}</td>
                <td><b>{item.reservation_code}</b></td>
                <td>{item.pickup_slot || item.pickup_time || 'n/a'}</td>
                <td>${item.total_amount}</td>
                <td><Status value={item.payment_status} /></td>
                <td><OrderTracker status={item.order_status || item.pickup_status} compact /></td>
                <td>
                  <div className="tableActions">
                    {item.payment_status !== 'paid' && !Number(item.is_donation) && <button className="primary" onClick={() => setPaying(item)}><CreditCard size={14} /> Pay</button>}
                    <button className="secondary" onClick={() => setReviewing(item)}><MessageSquare size={14} /> Review</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredReservations.length === 0 && <Empty title="No matching reservations" text="Try a different restaurant, food name, code or pickup slot." />}
      </div>
      {paying && (
        <CheckoutPanel
          reservation={paying}
          notify={notify}
          onClose={() => setPaying(null)}
          onPaid={(receipt) => {
            setPaymentReceipt(receipt);
            setPaymentNotice({type: 'success', title: 'Payment successful', text: `Transaction ${receipt.transactionId} confirmed.`});
            setPaying(null);
            load();
          }}
          onFailed={(message) => setPaymentNotice({type: 'failed', title: 'Payment failed', text: message})}
        />
      )}
      {paymentReceipt && <ReceiptPanel receipt={paymentReceipt} onClose={() => setPaymentReceipt(null)} />}
      {paymentNotice && <PaymentPopup notice={paymentNotice} onClose={() => setPaymentNotice(null)} />}
      {reviewing && (
        <div className="paymentPanel">
          <h3><MessageSquare /> Review {reviewing.title}</h3>
          <ReviewForm reservationId={reviewing.id} notify={notify} onSaved={() => setReviewing(null)} />
          <div className="actions tight"><button type="button" className="secondary" onClick={() => setReviewing(null)}>Cancel</button></div>
        </div>
      )}
    </section>
  );
}

function CheckoutPanel({reservation, notify, onClose, onPaid, onFailed}) {
  const [form, setForm] = useState({
    cardholder: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    billingEmail: '',
    billingAddress: '',
    billingCity: '',
    billingPostcode: '',
    termsAccepted: false
  });
  const [showTerms, setShowTerms] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const set = (key, value) => setForm({...form, [key]: value});

  const subtotal = Number(reservation.total_amount || 0);
  const tax = Number((subtotal * 0.1).toFixed(2));
  const serviceFee = Number(Math.max(0.75, subtotal * 0.035).toFixed(2));
  const total = Number((subtotal + tax + serviceFee).toFixed(2));

  const submit = (event) => {
    event.preventDefault();
    if (!form.termsAccepted) {
      notify('Please accept the Terms & Conditions first');
      return;
    }
    setProcessing(true);
    const cleanedCard = form.cardNumber.replace(/\D/g, '');
    const transactionId = `FSP-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    setTimeout(() => {
      if (cleanedCard.startsWith('4000') || cleanedCard.endsWith('0000')) {
        setProcessing(false);
        setConfirmation({status: 'failed', transactionId});
        onFailed('The simulated gateway declined this demo card. Try a different card number.');
        return;
      }

      post('payment.php', {reservation_id: reservation.id, card_last4: cleanedCard.slice(-4), transaction_id: transactionId})
        .then(() => {
          const receipt = {
            transactionId,
            reservation,
            cardLast4: cleanedCard.slice(-4),
            cardholder: form.cardholder,
            billingEmail: form.billingEmail,
            billingAddress: `${form.billingAddress}, ${form.billingCity} ${form.billingPostcode}`.trim(),
            subtotal,
            tax,
            serviceFee,
            total,
            paidAt: new Date().toLocaleString()
          };
          setProcessing(false);
          setConfirmation({status: 'success', transactionId});
          onPaid(receipt);
        })
        .catch((error) => {
          setProcessing(false);
          setConfirmation({status: 'failed', transactionId});
          onFailed(error.message);
        });
    }, 1100);
  };

  return (
    <section className="checkoutShell">
      <form className="checkoutPanel" onSubmit={submit}>
        <div className="checkoutMain">
          <div className="checkoutHeader">
            <span className="secureBadge"><LockKeyhole size={15} /> Secure demo gateway</span>
            <h3><CreditCard /> Checkout</h3>
            <p>This is a simulated FoodSaver payment. No real card is charged.</p>
          </div>
          <div className="paymentSection">
            <h4>Card Details</h4>
            <div className="paymentGrid">
              <input placeholder="Cardholder name" value={form.cardholder} onChange={(event) => set('cardholder', event.target.value)} required />
              <input placeholder="Card number" inputMode="numeric" value={form.cardNumber} onChange={(event) => set('cardNumber', event.target.value)} required />
              <input placeholder="Expiry date MM/YY" value={form.expiry} onChange={(event) => set('expiry', event.target.value)} required />
              <input placeholder="CVV" inputMode="numeric" value={form.cvv} onChange={(event) => set('cvv', event.target.value)} required />
            </div>
          </div>
          <div className="paymentSection">
            <h4>Billing Details</h4>
            <div className="paymentGrid">
              <input placeholder="Billing email" type="email" value={form.billingEmail} onChange={(event) => set('billingEmail', event.target.value)} required />
              <input placeholder="Street address" value={form.billingAddress} onChange={(event) => set('billingAddress', event.target.value)} required />
              <input placeholder="City" value={form.billingCity} onChange={(event) => set('billingCity', event.target.value)} required />
              <input placeholder="Postcode" value={form.billingPostcode} onChange={(event) => set('billingPostcode', event.target.value)} required />
            </div>
          </div>
          <label className="termsLine">
            <input type="checkbox" checked={form.termsAccepted} onChange={(event) => set('termsAccepted', event.target.checked)} />
            <span>I agree to the <button type="button" onClick={() => setShowTerms(true)}>Terms & Conditions</button> and Food Safety Guidelines.</span>
          </label>
          <div className="actions tight">
            <button className="primary" disabled={processing || !form.termsAccepted}>
              {processing ? <><LoaderCircle className="spin" size={16} /> Processing</> : <><LockKeyhole size={16} /> Pay ${total.toFixed(2)}</>}
            </button>
            <button type="button" className="secondary" onClick={onClose} disabled={processing}>Cancel</button>
          </div>
          {confirmation && (
            <div className={`gatewayState ${confirmation.status}`}>
              {confirmation.status === 'success' ? <CheckCircle2 /> : <XCircle />}
              <span>{confirmation.status === 'success' ? 'Gateway approved' : 'Gateway declined'} / {confirmation.transactionId}</span>
            </div>
          )}
        </div>
        <aside className="orderSummary">
          <h4>Order Summary</h4>
          <div className="summaryItem">
            <div>
              <b>{reservation.title}</b>
              <span>{reservation.restaurant_name} / Code {reservation.reservation_code} / Slot {reservation.pickup_slot || 'n/a'}</span>
            </div>
            <strong>${subtotal.toFixed(2)}</strong>
          </div>
          <dl>
            <div><dt>Subtotal</dt><dd>${subtotal.toFixed(2)}</dd></div>
            <div><dt>Estimated tax</dt><dd>${tax.toFixed(2)}</dd></div>
            <div><dt>Service fee</dt><dd>${serviceFee.toFixed(2)}</dd></div>
            <div className="total"><dt>Total</dt><dd>${total.toFixed(2)}</dd></div>
          </dl>
          <p className="hint">Pickup responsibility remains with the customer after payment confirmation.</p>
        </aside>
      </form>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
    </section>
  );
}

function TermsModal({onClose}) {
  return (
    <div className="modalOverlay" role="dialog" aria-modal="true">
      <div className="termsModal">
        <h3><FileText /> Terms & Conditions</h3>
        <p><b>Refund policy:</b> Demo payments are simulated. In a real system, refund requests would be reviewed against restaurant cancellation and pickup policies.</p>
        <p><b>Hygiene disclaimer:</b> Restaurants are responsible for accurate SOP declarations, allergen labelling, packaging, preparation dates and safe pickup windows.</p>
        <p><b>Pickup responsibility:</b> Customers must collect food within the listed pickup deadline and keep food at a safe temperature after collection.</p>
        <p><b>Food safety notes:</b> Do not consume food if packaging is damaged, labels are unclear, the pickup window has expired, or the item appears unsafe.</p>
        <button className="primary full" onClick={onClose}>I Understand</button>
      </div>
    </div>
  );
}

function PaymentPopup({notice, onClose}) {
  return (
    <div className="modalOverlay" role="dialog" aria-modal="true">
      <div className={`paymentPopup ${notice.type}`}>
        {notice.type === 'success' ? <CheckCircle2 /> : <XCircle />}
        <h3>{notice.title}</h3>
        <p>{notice.text}</p>
        <button className="primary full" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function ReceiptPanel({receipt, onClose}) {
  return (
    <section className="receiptPanel">
      <div className="receiptHeader">
        <span className="secureBadge"><CheckCircle2 size={15} /> Payment confirmation</span>
        <h3><FileText /> Reservation Receipt</h3>
      </div>
      <div className="receiptGrid">
        <div>
          <b>Transaction ID</b>
          <span>{receipt.transactionId}</span>
        </div>
        <div>
          <b>Reservation Code</b>
          <span>{receipt.reservation.reservation_code}</span>
        </div>
        <div>
          <b>Pickup Slot</b>
          <span>{receipt.reservation.pickup_slot || 'n/a'}</span>
        </div>
        <div>
          <b>Food</b>
          <span>{receipt.reservation.title}</span>
        </div>
        <div>
          <b>Paid</b>
          <span>{receipt.paidAt}</span>
        </div>
        <div>
          <b>Card</b>
          <span>Ending {receipt.cardLast4}</span>
        </div>
        <div>
          <b>Total</b>
          <span>${receipt.total.toFixed(2)}</span>
        </div>
      </div>
      <div className="receiptTotals">
        <span>Subtotal ${receipt.subtotal.toFixed(2)}</span>
        <span>Tax ${receipt.tax.toFixed(2)}</span>
        <span>Service fee ${receipt.serviceFee.toFixed(2)}</span>
      </div>
      <button className="secondary" onClick={onClose}>Close Receipt</button>
    </section>
  );
}

function RestaurantPortal({user, notify, setPage}) {
  const empty = {title: '', description: '', category: 'Meals', quantity: 1, original_price: '', discounted_price: '', pickup_time: '', pickup_slots: '', expiry_date: '', image_url: '', image_file: null, image_preview: '', is_donation: false, preparation_date: '', pickup_deadline: '', certificate_image: '', sop_notes: '', temperature_checked: false, packaging_sealed: false, allergen_labelled: false, staff_hygiene_checked: false, expiry_verified: false, compliance_confirmed: false};
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [orders, setOrders] = useState([]);
  const [listings, setListings] = useState([]);
  const [availability, setAvailability] = useState('open');
  const [notifications, setNotifications] = useState([]);
  const [reviewData, setReviewData] = useState({reviews: [], summary: {average: 0, count: 0}});
  const [sopData, setSopData] = useState({sops: [], reports: []});
  const set = (key, value) => setForm({...form, [key]: value});

  const load = () => {
    get('reservations.php').then((data) => setOrders(data.reservations)).catch(() => {});
    get('listings.php?mine=1').then((data) => {
      setListings(data.listings);
      if (data.listings?.[0]?.availability_status) setAvailability(data.listings[0].availability_status);
    }).catch(() => {});
    get('reviews.php?mine=1').then((data) => setReviewData(data)).catch(() => {});
    get('sop.php').then((data) => setSopData(data)).catch(() => {});
    get('notifications.php').then((data) => setNotifications(data.notifications || [])).catch(() => {});
  };
  useEffect(() => { if (user) load(); }, [user]);

  if (!user || user.role !== 'restaurant') return <Access setPage={setPage} />;

  const addListing = (event) => {
    event.preventDefault();
    postForm('listings.php', listingFormData(form))
      .then((data) => {
        notify('Listing added');
        setForm(empty);
        load();
      })
      .catch((error) => notify(error.message));
  };

  const uploadFoodImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!imageTypes.includes(file.type)) {
      notify('Food image must be JPG, JPEG, PNG or WEBP');
      return;
    }
    if (file.size > imageLimit) {
      notify('Food image must be 2MB or smaller');
      return;
    }
    setForm({...form, image_file: file, image_preview: URL.createObjectURL(file)});
  };

  const updateOrderStatus = (reservationId, order_status) => {
    post('reservations.php', {action: 'order_status', reservation_id: reservationId, order_status})
      .then(() => {
        notify('Order status updated');
        load();
      })
      .catch((error) => notify(error.message));
  };

  const updateListing = (listingId, status) => {
    post('listings.php', {action: 'status', listing_id: listingId, status})
      .then(() => {
        notify('Listing status updated');
        load();
      })
      .catch((error) => notify(error.message));
  };

  const updateAvailability = (availability_status) => {
    setAvailability(availability_status);
    post('listings.php', {action: 'availability', availability_status})
      .then(() => {
        notify('Restaurant availability updated');
        load();
      })
      .catch((error) => notify(error.message));
  };

  const uploadCertificate = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set('certificate_image', reader.result);
    reader.readAsDataURL(file);
  };

  const analytics = {
    totalOrders: orders.length,
    totalRevenue: orders.reduce((sum, order) => sum + (order.payment_status === 'paid' ? Number(order.total_amount || 0) : 0), 0).toFixed(2),
    activeListings: listings.filter((item) => item.status === 'available' && Number(item.quantity) > 0).length,
    soldOutListings: listings.filter((item) => item.status === 'sold_out' || Number(item.quantity) <= 0).length,
    foodSaved: orders.filter((order) => order.payment_status === 'paid' || Number(order.is_donation)).reduce((sum, order) => sum + Number(order.quantity || 0), 0),
    todayReservations: orders.filter((order) => new Date(order.created_at).toDateString() === new Date().toDateString()).length
  };

  return (
    <section>
      <PortalHead icon={<Utensils />} eyebrow="Restaurant side" title="Restaurant Portal" />
      <div className="grid3 compactStats">
        <Metric label="Total orders" value={analytics.totalOrders} />
        <Metric label="Total revenue" value={`$${analytics.totalRevenue}`} />
        <Metric label="Active listings" value={analytics.activeListings} />
        <Metric label="Sold-out listings" value={analytics.soldOutListings} />
        <Metric label="Average rating" value={reviewData.summary.average || '0'} />
        <Metric label="Total reviews" value={reviewData.summary.count} />
        <Metric label="Food saved" value={analytics.foodSaved} />
        <Metric label="Reservations today" value={analytics.todayReservations} />
      </div>
      <SustainabilityCards impact={impactFromMeals(analytics.foodSaved)} />
      <NotificationsPanel notifications={notifications} />
      <div className="card availabilityPanel">
        <h3><Store /> Restaurant Availability</h3>
        <div className="segmented">
          {['open', 'closed', 'temporarily_unavailable'].map((status) => (
            <button key={status} className={availability === status ? 'active' : ''} onClick={() => updateAvailability(status)} type="button">{status.replaceAll('_', ' ')}</button>
          ))}
        </div>
      </div>
      <div className="twoCol">
        <form className="card form compact" onSubmit={addListing}>
          <h3><PlusCircle /> Add Food Listing</h3>
          <input placeholder="Food title" value={form.title} onChange={(event) => set('title', event.target.value)} required />
          <textarea placeholder="Description" value={form.description} onChange={(event) => set('description', event.target.value)} />
          <div className="formGrid">
            <select value={form.category} onChange={(event) => set('category', event.target.value)}>{categories.filter((item) => item !== 'All').map((name) => <option key={name}>{name}</option>)}</select>
            <input type="number" min="1" placeholder="Quantity" value={form.quantity} onChange={(event) => set('quantity', event.target.value)} required />
            <input type="number" min="0" step="0.01" placeholder="Original price" value={form.original_price} onChange={(event) => set('original_price', event.target.value)} required />
            <input type="number" min="0" step="0.01" placeholder="Discounted price" value={form.discounted_price} onChange={(event) => set('discounted_price', event.target.value)} required />
            <input placeholder="Pickup time" value={form.pickup_time} onChange={(event) => set('pickup_time', event.target.value)} required />
            <input placeholder="Pickup slots, comma separated" value={form.pickup_slots} onChange={(event) => set('pickup_slots', event.target.value)} />
            <input type="date" value={form.expiry_date} onChange={(event) => set('expiry_date', event.target.value)} required />
          </div>
          <label className="check compliance">
            <input type="checkbox" checked={Boolean(form.is_donation)} onChange={(event) => set('is_donation', event.target.checked)} />
            Mark as emergency donation / free pickup
          </label>
          <div className="imageOptions">
            <h4><FileImage /> Listing Image</h4>
            <label className="fileUpload"><FileImage size={16} /> Option 1: Upload image from device<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={uploadFoodImage} /></label>
            <label><span>Option 2: Image URL backup</span><input placeholder="Paste external image URL" value={form.image_url} onChange={(event) => set('image_url', event.target.value)} /></label>
            {(form.image_preview || form.image_url) && <img className="listingImagePreview" src={form.image_preview || form.image_url} alt="" />}
            <p className="hint">Uploaded image is used first. URL stays as a backup. JPG, PNG, JPEG or WEBP up to 2MB.</p>
          </div>
          <div className="sopCreateBox">
            <h4><ShieldCheck /> Linked Hygiene SOP</h4>
            <div className="formGrid">
              <label><span>Preparation date</span><input type="date" value={form.preparation_date} onChange={(event) => set('preparation_date', event.target.value)} /></label>
              <label><span>Pickup deadline</span><input placeholder="Pickup deadline" value={form.pickup_deadline} onChange={(event) => set('pickup_deadline', event.target.value)} /></label>
            </div>
            <div className="checkGrid">
              {sopChecks.map(([key, label]) => (
                <label className="check" key={key}>
                  <input type="checkbox" checked={Boolean(form[key])} onChange={(event) => set(key, event.target.checked)} />
                  {label}
                </label>
              ))}
            </div>
            <label className="fileUpload"><FileImage size={16} /> Hygiene certificate/image<input type="file" accept="image/*" onChange={uploadCertificate} /></label>
            {form.certificate_image && <img className="certificatePreview" src={form.certificate_image} alt="" />}
            <textarea placeholder="SOP notes" value={form.sop_notes} onChange={(event) => set('sop_notes', event.target.value)}></textarea>
            <label className="check compliance">
              <input type="checkbox" checked={Boolean(form.compliance_confirmed)} onChange={(event) => set('compliance_confirmed', event.target.checked)} />
              I confirm this listing follows FoodSaver hygiene compliance requirements.
            </label>
          </div>
          <button className="primary full">Add Listing</button>
        </form>

        <div className="stack">
          <div className="card">
            <h3><PackageCheck /> Incoming Reservations</h3>
            <div className="tableScroll">
              <table>
                <thead><tr><th>Customer</th><th>Food</th><th>Slot</th><th>Payment</th><th>Order Status</th><th>Code</th></tr></thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.customer_name}</td>
                      <td>{order.title}</td>
                      <td>{order.pickup_slot || 'n/a'}</td>
                      <td><Status value={order.payment_status} /></td>
                      <td>
                        <select value={order.order_status || 'pending'} onChange={(event) => updateOrderStatus(order.id, event.target.value)}>
                          {orderStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                        </select>
                      </td>
                      <td><b>{order.reservation_code}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3><Store /> My Listings</h3>
            <div className="listingList">
              {listings.map((item) => (
                <div className="listingRow" key={item.id}>
                  <img className="listingThumb" src={listingImage(item)} alt="" />
                  <div>
                    <b>{item.title}</b>
                    <span>{item.quantity} left / ${item.discounted_price} / {item.category} / Hygiene {item.sop_compliance_status || 'pending'}</span>
                  </div>
                  {Number(item.is_donation) === 1 && <Status value="donation" />}
                  <div className="listingActions">
                    <button className="secondary" onClick={() => setEditing(item)}>Edit</button>
                    <select value={item.status} onChange={(event) => updateListing(item.id, event.target.value)}>
                      {['available', 'reserved', 'sold_out'].map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {editing && <EditListingForm item={editing} notify={notify} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}

          <div className="card">
            <h3><ShieldCheck /> SOP Management</h3>
            <div className="listingList">
              {sopData.sops.map((sop) => (
                <SopManagementRow key={sop.id} sop={sop} notify={notify} onSaved={load} />
              ))}
            </div>
          </div>

          <div className="card">
            <h3><AlertTriangle /> Hygiene Warnings</h3>
            <div className="listingList">
              {sopData.reports.length === 0 && <p className="hint">No hygiene warnings reported.</p>}
              {sopData.reports.map((report) => (
                <div className="listingRow warningRow" key={report.id}>
                  <div>
                    <b>{report.listing_title}</b>
                    <span>{report.customer_name || 'Customer'}: {report.concern}</span>
                  </div>
                  <Status value={report.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3><Star /> Customer Reviews</h3>
            <ReviewList reviews={reviewData.reviews} />
          </div>
        </div>
      </div>
    </section>
  );
}

function EditListingForm({item, notify, onCancel, onSaved}) {
  const [form, setForm] = useState({
    title: item.title || '',
    description: item.description || '',
    category: item.category || 'Dinner',
    quantity: item.quantity || 1,
    original_price: item.original_price || '',
    discounted_price: item.discounted_price || '',
    pickup_time: item.pickup_time || '',
    pickup_slots: item.pickup_slots || item.available_pickup_slots || item.pickup_time || '',
    expiry_date: item.expiry_date || '',
    image_url: item.image_url || '',
    image_file: null,
    image_preview: listingImage(item),
    status: item.status || 'available',
    is_donation: Boolean(Number(item.is_donation)),
    preparation_date: item.sop_preparation_date || item.expiry_date || '',
    pickup_deadline: item.sop_pickup_deadline || item.pickup_time || '',
    certificate_image: item.sop_certificate_image || '',
    sop_notes: item.sop_notes || '',
    temperature_checked: Boolean(Number(item.sop_temperature_checked)),
    packaging_sealed: Boolean(Number(item.sop_packaging_sealed)),
    allergen_labelled: Boolean(Number(item.sop_allergen_labelled)),
    staff_hygiene_checked: Boolean(Number(item.sop_staff_hygiene_checked)),
    expiry_verified: Boolean(Number(item.sop_expiry_verified)),
    compliance_confirmed: Boolean(Number(item.sop_compliance_confirmed))
  });
  const set = (key, value) => setForm({...form, [key]: value});

  const uploadFoodImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!imageTypes.includes(file.type)) {
      notify('Food image must be JPG, JPEG, PNG or WEBP');
      return;
    }
    if (file.size > imageLimit) {
      notify('Food image must be 2MB or smaller');
      return;
    }
    setForm({...form, image_file: file, image_preview: URL.createObjectURL(file)});
  };

  const submit = (event) => {
    event.preventDefault();
    postForm('listings.php', listingFormData(form, {action: 'update', listing_id: item.id}))
      .then(() => {
        notify('Listing updated');
        onSaved();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <form className="card form compact editListingForm" onSubmit={submit}>
      <h3><FileImage /> Edit Listing</h3>
      <img className="editImagePreview" src={form.image_preview || form.image_url || foodFallback} alt="" />
      <input placeholder="Food title" value={form.title} onChange={(event) => set('title', event.target.value)} required />
      <textarea placeholder="Description" value={form.description} onChange={(event) => set('description', event.target.value)} />
      <div className="formGrid">
        <select value={form.category} onChange={(event) => set('category', event.target.value)}>{categories.filter((value) => value !== 'All').map((name) => <option key={name}>{name}</option>)}</select>
        <input type="number" min="0" placeholder="Quantity" value={form.quantity} onChange={(event) => set('quantity', event.target.value)} required />
        <input type="number" min="0" step="0.01" placeholder="Original price" value={form.original_price} onChange={(event) => set('original_price', event.target.value)} required />
        <input type="number" min="0" step="0.01" placeholder="Discounted price" value={form.discounted_price} onChange={(event) => set('discounted_price', event.target.value)} required />
        <input placeholder="Pickup time" value={form.pickup_time} onChange={(event) => set('pickup_time', event.target.value)} required />
        <input placeholder="Pickup slots, comma separated" value={form.pickup_slots} onChange={(event) => set('pickup_slots', event.target.value)} />
        <input type="date" value={form.expiry_date} onChange={(event) => set('expiry_date', event.target.value)} required />
        <select value={form.status} onChange={(event) => set('status', event.target.value)}>
          {['available', 'reserved', 'sold_out'].map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>
      <label className="check compliance">
        <input type="checkbox" checked={Boolean(form.is_donation)} onChange={(event) => set('is_donation', event.target.checked)} />
        Emergency donation / free pickup
      </label>
      <div className="imageOptions">
        <label className="fileUpload"><FileImage size={16} /> Replace with uploaded image<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={uploadFoodImage} /></label>
        <label><span>Update image URL backup</span><input placeholder="Image URL" value={form.image_url} onChange={(event) => set('image_url', event.target.value)} /></label>
      </div>
      <div className="sopCreateBox">
        <h4><ShieldCheck /> Hygiene SOP Details</h4>
        <div className="formGrid">
          <label><span>Preparation date</span><input type="date" value={form.preparation_date} onChange={(event) => set('preparation_date', event.target.value)} /></label>
          <label><span>Pickup deadline</span><input value={form.pickup_deadline} onChange={(event) => set('pickup_deadline', event.target.value)} /></label>
        </div>
        <div className="checkGrid">
          {sopChecks.map(([key, label]) => (
            <label className="check" key={key}>
              <input type="checkbox" checked={Boolean(form[key])} onChange={(event) => set(key, event.target.checked)} />
              {label}
            </label>
          ))}
        </div>
        <textarea placeholder="SOP notes" value={form.sop_notes} onChange={(event) => set('sop_notes', event.target.value)} />
        <label className="check compliance">
          <input type="checkbox" checked={Boolean(form.compliance_confirmed)} onChange={(event) => set('compliance_confirmed', event.target.checked)} />
          Hygiene compliance confirmed
        </label>
      </div>
      <div className="actions tight"><button className="primary">Save Changes</button><button type="button" className="secondary" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function SopPortal({user, notify, setPage}) {
  const [form, setForm] = useState({notes: '', compliance_confirmed: false});
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);

  const load = () => get('sop.php').then((data) => {
    setHistory(data.sops);
    setReports(data.reports || []);
  }).catch(() => {});
  useEffect(() => { if (user?.role === 'restaurant') load(); }, [user]);

  if (!user || user.role !== 'restaurant') return <Access setPage={setPage} />;

  const submit = (event) => {
    event.preventDefault();
    post('sop.php', form)
      .then(() => {
        notify('Hygiene SOP submitted');
        setForm({notes: '', compliance_confirmed: false});
        load();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <section>
      <PortalHead icon={<ClipboardCheck />} eyebrow="Food safety" title="Hygiene SOP Checklist" />
      <div className="twoCol balanced">
        <form className="form card compact" onSubmit={submit}>
          {sopChecks.map(([key, label]) => (
            <label className="check" key={key}>
              <input type="checkbox" checked={Boolean(form[key])} onChange={(event) => setForm({...form, [key]: event.target.checked})} />
              {label}
            </label>
          ))}
          <label className="check compliance">
            <input type="checkbox" checked={Boolean(form.compliance_confirmed)} onChange={(event) => setForm({...form, compliance_confirmed: event.target.checked})} />
            Hygiene compliance confirmed
          </label>
          <textarea placeholder="Notes" value={form.notes} onChange={(event) => setForm({...form, notes: event.target.value})}></textarea>
          <button className="primary full">Submit SOP</button>
        </form>
        <div className="card">
          <h3><BadgeCheck /> Recent SOP Records</h3>
          <div className="listingList">
            {history.map((item) => (
              <div className="listingRow" key={item.id}>
                <div>
                  <b>{item.listing_title || item.date_submitted}</b>
                  <span>{item.notes || 'No notes'} / Prep {item.preparation_date || 'n/a'} / Deadline {item.pickup_deadline || item.pickup_time || 'n/a'}</span>
                </div>
                <Status value={item.compliance_status || (Number(item.expiry_verified) ? 'verified' : 'pending')} />
              </div>
            ))}
          </div>
        </div>
        <div className="card fullSpan">
          <h3><AlertTriangle /> Hygiene Warning Notifications</h3>
          <div className="listingList">
            {reports.length === 0 && <p className="hint">No active hygiene reports.</p>}
            {reports.map((report) => (
              <div className="listingRow warningRow" key={report.id}>
                <div>
                  <b>{report.listing_title}</b>
                  <span>{report.customer_name || 'Customer'}: {report.concern}</span>
                </div>
                <Status value={report.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function AdminPortal({user, notify}) {
  const [data, setData] = useState(null);
  const load = () => get('admin.php').then(setData).catch(() => {});
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  if (!user || user.role !== 'admin') return <Access />;
  if (!data) return <Empty title="Loading admin dashboard" text="Fetching system totals." />;

  const updateSopStatus = (sopId, admin_status) => {
    post('admin.php', {action: 'sop_status', sop_id: sopId, admin_status})
      .then(() => {
        notify('Hygiene SOP status updated');
        load();
      })
      .catch((error) => notify(error.message));
  };

  const updateReportStatus = (reportId, status) => {
    post('admin.php', {action: 'report_status', report_id: reportId, status})
      .then(() => {
        notify('Hygiene report updated');
        load();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <section>
      <PortalHead icon={<Users />} eyebrow="System view" title="Admin Dashboard" />
      <div className="grid3 compactStats">
        <Metric label="Restaurants" value={data.stats.restaurants} />
        <Metric label="Listings" value={data.stats.listings} />
        <Metric label="Reservations" value={data.stats.reservations} />
        <Metric label="SOP records" value={data.stats.sops} />
        <Metric label="New messages" value={data.stats.messages} />
        <Metric label="Paid revenue" value={`$${data.stats.revenue}`} />
        <Metric label="Reviews" value={data.stats.reviews} />
        <Metric label="Hygiene warnings" value={data.stats.unsafe} />
        <Metric label="Open reports" value={data.stats.hygiene_reports} />
        <Metric label="Sold out records" value={data.stats.sold_out_listings} />
      </div>
      <SustainabilityCards impact={data.impact} />
      <div className="twoCol balanced adminHygiene">
        <div className="card">
          <h3><ShieldCheck /> Hygiene Compliance Monitor</h3>
          <div className="listingList">
            {data.hygiene_sops.map((sop) => (
              <div className="listingRow" key={sop.id}>
                <div>
                  <b>{sop.listing_title || 'General SOP'}</b>
                  <span>{sop.restaurant_name} / {sop.compliance_status} / {sop.admin_status}</span>
                </div>
                <select value={sop.admin_status} onChange={(event) => updateSopStatus(sop.id, event.target.value)}>
                  {['pending', 'approved', 'rejected', 'flagged'].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3><AlertTriangle /> Reported Listings</h3>
          <div className="listingList">
            {data.hygiene_reports.length === 0 && <p className="hint">No hygiene reports yet.</p>}
            {data.hygiene_reports.map((report) => (
              <div className="listingRow warningRow" key={report.id}>
                <div>
                  <b>{report.listing_title}</b>
                  <span>{report.restaurant_name} / {report.customer_name || 'Customer'}: {report.concern}</span>
                </div>
                <select value={report.status} onChange={(event) => updateReportStatus(report.id, event.target.value)}>
                  {['new', 'approved', 'rejected', 'flagged'].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card adminRecords">
        <h3><Truck /> Order Status Records</h3>
        <div className="listingList">
          {data.reservations.map((item) => (
            <div className="listingRow" key={item.id}>
              <div>
                <b>{item.title}</b>
                <span>{item.customer_name} / {item.restaurant_name} / Slot {item.pickup_slot || 'n/a'} / Code {item.reservation_code}</span>
              </div>
              <OrderTracker status={item.order_status || item.pickup_status} compact />
            </div>
          ))}
        </div>
      </div>
      <div className="card adminRecords">
        <h3><Store /> Listing Image Records</h3>
        <div className="listingList">
          {data.listing_records.map((item) => (
            <div className="listingRow" key={item.id}>
              <img className="listingThumb" src={listingImage(item)} alt="" />
              <div>
                <b>{item.title}</b>
                <span>{item.restaurant_name} / {item.category} / Qty {item.quantity} / ${item.discounted_price} / Pickup {item.pickup_time}</span>
              </div>
              <Status value={item.status} />
            </div>
          ))}
        </div>
      </div>
      <div className="card adminRecords">
        <h3><PackageCheck /> Sold Out Listing Records</h3>
        <div className="listingList">
          {data.sold_out_listings.length === 0 && <p className="hint">No sold out listings recorded yet.</p>}
          {data.sold_out_listings.map((item) => (
            <div className="listingRow" key={item.id}>
              <img className="listingThumb" src={listingImage(item)} alt="" />
              <div>
                <b>{item.title}</b>
                <span>{item.restaurant_name} / Qty {item.quantity} / ${item.discounted_price} / {item.created_at}</span>
              </div>
              <Status value={item.status} />
            </div>
          ))}
        </div>
      </div>
      <div className="tableBox">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
          <tbody>{data.users.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td>{item.role}</td><td>{item.created_at}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function HygieneCard({item}) {
  const checks = [
    Number(item.sop_temperature_checked),
    Number(item.sop_packaging_sealed),
    Number(item.sop_allergen_labelled),
    Number(item.sop_staff_hygiene_checked),
    Number(item.sop_expiry_verified)
  ];
  const completed = checks.filter(Boolean).length;
  const status = item.sop_compliance_status || 'pending';
  const safe = status === 'compliant' && item.sop_admin_status !== 'flagged';

  return (
    <div className={`hygieneCard hygiene-${status}`}>
      <div className="rowBetween">
        <h4><ShieldCheck /> Hygiene Status</h4>
        <span className={safe ? 'safetyBadge' : 'safetyBadge warning'}>{safe ? 'Cleanliness verified' : 'Needs review'}</span>
      </div>
      <div className="progressLine"><span style={{width: `${(completed / 5) * 100}%`}}></span></div>
      <div className="hygieneMeta">
        <span><BadgeCheck size={14} /> {completed}/5 SOP checks</span>
        <span><CalendarDays size={14} /> Prep {item.sop_preparation_date || 'not set'}</span>
        <span><Truck size={14} /> Deadline {item.sop_pickup_deadline || item.pickup_time}</span>
      </div>
      <div className="miniChecks">
        <span className={Number(item.sop_temperature_checked) ? 'done' : ''}>Temperature</span>
        <span className={Number(item.sop_packaging_sealed) ? 'done' : ''}>Packaging</span>
        <span className={Number(item.sop_allergen_labelled) ? 'done' : ''}>Allergens</span>
        <span className={Number(item.sop_staff_hygiene_checked) ? 'done' : ''}>Staff hygiene</span>
        <span className={Number(item.sop_expiry_verified) ? 'done' : ''}>Expiry</span>
      </div>
      {item.sop_certificate_image && <img className="certificateThumb" src={item.sop_certificate_image} alt="" />}
      {Number(item.hygiene_warning_count) > 0 && <p className="hygieneWarning"><AlertTriangle size={14} /> {item.hygiene_warning_count} hygiene concern open</p>}
    </div>
  );
}

function SopManagementRow({sop, notify, onSaved}) {
  const [form, setForm] = useState({
    preparation_date: sop.preparation_date || '',
    pickup_deadline: sop.pickup_deadline || '',
    temperature_checked: Boolean(Number(sop.temperature_checked)),
    packaging_sealed: Boolean(Number(sop.packaging_sealed)),
    allergen_labelled: Boolean(Number(sop.allergen_labelled)),
    staff_hygiene_checked: Boolean(Number(sop.staff_hygiene_checked)),
    expiry_verified: Boolean(Number(sop.expiry_verified)),
    compliance_confirmed: Boolean(Number(sop.compliance_confirmed)),
    certificate_image: sop.certificate_image || '',
    notes: sop.notes || ''
  });

  const set = (key, value) => setForm({...form, [key]: value});
  const save = () => {
    post('sop.php', {action: 'update', sop_id: sop.id, ...form})
      .then(() => {
        notify('Linked SOP updated');
        onSaved?.();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <div className="sopManageItem">
      <div className="rowBetween">
        <div>
          <b>{sop.listing_title || 'General SOP'}</b>
          <span>Warnings {sop.warning_count || 0} / Updated {sop.updated_at || sop.created_at}</span>
        </div>
        <Status value={sop.compliance_status || 'pending'} />
      </div>
      <div className="formGrid">
        <input type="date" value={form.preparation_date} onChange={(event) => set('preparation_date', event.target.value)} />
        <input placeholder="Pickup deadline" value={form.pickup_deadline} onChange={(event) => set('pickup_deadline', event.target.value)} />
      </div>
      <div className="checkGrid">
        {sopChecks.map(([key, label]) => (
          <label className="check" key={key}>
            <input type="checkbox" checked={Boolean(form[key])} onChange={(event) => set(key, event.target.checked)} />
            {label}
          </label>
        ))}
      </div>
      <textarea placeholder="SOP notes" value={form.notes} onChange={(event) => set('notes', event.target.value)}></textarea>
      <label className="check compliance">
        <input type="checkbox" checked={Boolean(form.compliance_confirmed)} onChange={(event) => set('compliance_confirmed', event.target.checked)} />
        Compliance confirmed
      </label>
      <button className="primary full" onClick={save}>Update SOP</button>
    </div>
  );
}

function Contact({notify}) {
  const [form, setForm] = useState({name: '', email: '', message: ''});
  const set = (key, value) => setForm({...form, [key]: value});
  const submit = (event) => {
    event.preventDefault();
    post('contact.php', form)
      .then(() => {
        notify('Message sent');
        setForm({name: '', email: '', message: ''});
      })
      .catch((error) => notify(error.message));
  };
  return (
    <Form title="Contact Support" submit={submit} variant="contact">
      <input placeholder="Name" value={form.name} onChange={(event) => set('name', event.target.value)} />
      <input placeholder="Email" value={form.email} onChange={(event) => set('email', event.target.value)} />
      <textarea placeholder="Message" value={form.message} onChange={(event) => set('message', event.target.value)}></textarea>
      <button className="primary full"><Phone size={16} /> Send</button>
    </Form>
  );
}

function ReviewForm({listingId, reservationId, notify, onSaved, compact = false}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const submit = (event) => {
    event.preventDefault();
    post('reviews.php', {listing_id: listingId, reservation_id: reservationId, rating, comment})
      .then(() => {
        notify('Review posted');
        setRating(5);
        setComment('');
        onSaved?.();
      })
      .catch((error) => notify(error.message));
  };

  return (
    <form className={compact ? 'reviewForm compactReview' : 'reviewForm'} onSubmit={submit}>
      <StarInput value={rating} onChange={setRating} />
      <textarea placeholder="Share your feedback" value={comment} onChange={(event) => setComment(event.target.value)} required />
      <button className="primary full"><MessageSquare size={15} /> Post Review</button>
    </form>
  );
}

function StarInput({value, onChange}) {
  return (
    <div className="starInput" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((number) => (
        <button type="button" key={number} className={number <= value ? 'selected' : ''} onClick={() => onChange(number)} aria-label={`${number} stars`}>
          <Star size={19} />
        </button>
      ))}
    </div>
  );
}

function Stars({value}) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="stars" aria-label={`${value || 0} star rating`}>
      {[1, 2, 3, 4, 5].map((number) => <Star key={number} size={15} className={number <= rounded ? 'filled' : ''} />)}
    </span>
  );
}

function ReviewSummary({reviews}) {
  const count = reviews.length;
  const average = count ? (reviews.reduce((sum, item) => sum + Number(item.rating), 0) / count).toFixed(1) : '0.0';
  return (
    <div className="reviewSummary">
      <Stars value={average} />
      <span>{average} ({count})</span>
    </div>
  );
}

function ReviewList({reviews, compact = false}) {
  if (!reviews.length) return <p className="hint">No customer reviews yet.</p>;
  return (
    <div className={compact ? 'reviewsList compact' : 'reviewsList'}>
      {reviews.map((review) => (
        <article className="reviewItem" key={review.id}>
          <div className="rowBetween">
            <b>{review.customer_name}</b>
            <Stars value={review.rating} />
          </div>
          <p>{review.comment}</p>
          <span>{review.listing_title} / {new Date(review.created_at).toLocaleDateString()}</span>
        </article>
      ))}
    </div>
  );
}

function OrderTracker({status, compact = false}) {
  const normalized = {
    reserved: 'confirmed',
    ready: 'ready_for_pickup',
    picked_up: 'completed'
  }[status] || status || 'pending';
  const activeIndex = orderStatuses.indexOf(normalized);
  return (
    <div className={compact ? 'orderTracker compact' : 'orderTracker'}>
      {orderStatuses.map((step, index) => (
        <span key={step} className={index <= activeIndex && normalized !== 'cancelled' ? 'done' : step === normalized ? 'current' : ''}>
          {compact ? (step === normalized ? step.replaceAll('_', ' ') : '') : step.replaceAll('_', ' ')}
        </span>
      ))}
      {compact && <Status value={normalized} />}
    </div>
  );
}

function SustainabilityCards({impact}) {
  if (!impact) return null;
  return (
    <div className="grid3 compactStats sustainabilityCards">
      <Metric label="Meals saved" value={impact.meals_saved || 0} />
      <Metric label="Food waste reduced" value={`${impact.food_waste_kg || 0}kg`} />
      <Metric label="CO2 saved" value={`${impact.co2_saved_kg || 0}kg`} />
    </div>
  );
}

function NotificationsPanel({notifications}) {
  return (
    <div className="card notificationsPanel">
      <h3><Bell /> Notifications</h3>
      <div className="listingList">
        {(!notifications || notifications.length === 0) && <p className="hint">No notifications yet.</p>}
        {(notifications || []).slice(0, 6).map((item) => (
          <div className="listingRow" key={item.id}>
            <div>
              <b>{item.title}</b>
              <span>{item.message}</span>
            </div>
            <Status value={item.type || 'info'} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PortalHead({icon, eyebrow, title}) {
  return (
    <div className="portalHead">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{icon} {title}</h2>
    </div>
  );
}

function Metric({label, value}) {
  return <div className="card metric"><b>{value}</b><span>{label}</span></div>;
}

function Status({value}) {
  return <span className={`status status-${String(value).replaceAll('_', '-')}`}>{String(value).replaceAll('_', ' ')}</span>;
}

function Empty({title, text}) {
  return <div className="empty"><h3>{title}</h3><p>{text}</p></div>;
}

function Access({setPage}) {
  return (
    <section className="band access">
      <h2>Access Required</h2>
      <p>Please login with the correct account type to view this portal.</p>
      {setPage && <button className="primary" onClick={() => setPage('login')}>Go to Login</button>}
    </section>
  );
}

function Footer() {
  return <footer>FoodSaver 2026 / React, PHP and MySQL / Restaurant and customer portals</footer>;
}

createRoot(document.getElementById('root')).render(<App />);
