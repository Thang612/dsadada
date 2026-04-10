import { useState, useEffect, FormEvent } from 'react';
import { 
  LayoutDashboard, 
  Bed, 
  CalendarCheck, 
  Users, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Plus, 
  Search, 
  Bell, 
  UserCircle,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { getSupabase } from '@/src/lib/supabase';
import { cn, formatCurrency } from '@/src/lib/utils';
import type { Room, Booking, Customer } from '@/src/types';

// --- Mock Data (Fallback if Supabase is empty) ---
const MOCK_ROOMS: Room[] = [
  { id: '1', room_number: '101', type: 'single', status: 'available', price_per_night: 500000, floor: 1 },
  { id: '2', room_number: '102', type: 'double', status: 'occupied', price_per_night: 800000, floor: 1 },
  { id: '3', room_number: '201', type: 'suite', status: 'cleaning', price_per_night: 1500000, floor: 2 },
  { id: '4', room_number: '202', type: 'deluxe', status: 'available', price_per_night: 1200000, floor: 2 },
];

const MOCK_STATS = [
  { name: 'Thứ 2', revenue: 4500000 },
  { name: 'Thứ 3', revenue: 5200000 },
  { name: 'Thứ 4', revenue: 4800000 },
  { name: 'Thứ 5', revenue: 6100000 },
  { name: 'Thứ 6', revenue: 7500000 },
  { name: 'Thứ 7', revenue: 8200000 },
  { name: 'Chủ Nhật', revenue: 7800000 },
];

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: any; 
  label: string; 
  active: boolean; 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200",
      active 
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ icon: Icon, label, value, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <span className={cn(
          "text-xs font-bold px-2 py-1 rounded-full",
          trend > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
    <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAddRoomModalOpen, setIsAddRoomModalOpen] = useState(false);
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);
  const [isAddBookingModalOpen, setIsAddBookingModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [newRoom, setNewRoom] = useState<Partial<Room>>({
    room_number: '',
    type: 'single',
    status: 'available',
    price_per_night: 500000,
    floor: 1,
    description: ''
  });
  const [newBooking, setNewBooking] = useState<Partial<Booking>>({
    room_id: '',
    customer_name: '',
    customer_email: '',
    check_in: new Date().toISOString().split('T')[0],
    check_out: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    status: 'pending',
    total_price: 0
  });
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    try {
      const sb = getSupabase();
      checkUser();
      const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      });

      return () => {
        authListener.subscription.unsubscribe();
      };
    } catch (err) {
      console.error('Supabase init error:', err);
      setAuthLoading(false);
    }
  }, []);

  const checkUser = async () => {
    try {
      const { data: { session } } = await getSupabase().auth.getSession();
      setUser(session?.user ?? null);
    } catch (err) {
      console.error('Check user error:', err);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchRooms();
      fetchBookings();
      fetchCustomers();
    }
  }, [user]);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const { data, error } = await getSupabase().from('rooms').select('*');
      if (error) throw error;
      if (data && data.length > 0) setRooms(data);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      const { data, error } = await getSupabase().from('bookings').select('*, rooms(*)');
      if (error) throw error;
      if (data) setBookings(data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  };

  const fetchCustomers = async () => {
    try {
      const { data, error } = await getSupabase().from('customers').select('*');
      if (error) throw error;
      if (data) setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
    }
  };

  const handleAddRoom = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const { data, error } = await getSupabase()
        .from('rooms')
        .insert([newRoom])
        .select();

      if (error) throw error;

      if (data) {
        setRooms([...rooms, data[0]]);
        setIsAddRoomModalOpen(false);
        setNewRoom({
          room_number: '',
          type: 'single',
          status: 'available',
          price_per_night: 500000,
          floor: 1,
          description: ''
        });
        alert('Thêm phòng thành công!');
      }
    } catch (err: any) {
      console.error('Error adding room:', err);
      const errorMessage = err.message || 'Có lỗi xảy ra khi thêm phòng.';
      const errorDetails = err.details ? `\nChi tiết: ${err.details}` : '';
      const errorHint = err.hint ? `\nGợi ý: ${err.hint}` : '';
      
      alert(`${errorMessage}${errorDetails}${errorHint}\n\nVui lòng đảm bảo bạn đã tạo bảng 'rooms' trong Supabase với các cột: room_number, type, status, price_per_night, floor, description.`);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      setLoading(true);
      const { data, error } = await getSupabase()
        .from('rooms')
        .update({
          room_number: editingRoom.room_number,
          type: editingRoom.type,
          status: editingRoom.status,
          price_per_night: editingRoom.price_per_night,
          floor: editingRoom.floor,
          description: editingRoom.description
        })
        .eq('id', editingRoom.id)
        .select();

      if (error) throw error;

      if (data) {
        setRooms(rooms.map(r => r.id === editingRoom.id ? data[0] : r));
        setIsEditRoomModalOpen(false);
        setEditingRoom(null);
        alert('Cập nhật phòng thành công!');
      }
    } catch (err: any) {
      console.error('Error updating room:', err);
      alert(`Lỗi: ${err.message || 'Không thể cập nhật phòng'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa phòng này?')) return;
    try {
      setLoading(true);
      const { error } = await getSupabase()
        .from('rooms')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setRooms(rooms.filter(r => r.id !== id));
      alert('Xóa phòng thành công!');
    } catch (err: any) {
      console.error('Error deleting room:', err);
      alert(`Lỗi: ${err.message || 'Không thể xóa phòng'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBooking = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      // Calculate total price if not set
      const room = rooms.find(r => r.id === newBooking.room_id);
      if (!room) throw new Error('Vui lòng chọn phòng');

      const checkIn = new Date(newBooking.check_in!);
      const checkOut = new Date(newBooking.check_out!);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      const totalPrice = nights * room.price_per_night;

      const { data, error } = await getSupabase()
        .from('bookings')
        .insert([{
          ...newBooking,
          total_price: totalPrice
        }])
        .select(`
          *,
          rooms (*)
        `);

      if (error) throw error;

      if (data) {
        setBookings([...bookings, data[0]]);
        setIsAddBookingModalOpen(false);
        setNewBooking({
          room_id: '',
          customer_name: '',
          customer_email: '',
          check_in: new Date().toISOString().split('T')[0],
          check_out: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          status: 'pending',
          total_price: 0
        });
        alert('Đặt phòng thành công!');
        fetchRooms(); // Refresh rooms to see updated status if any
      }
    } catch (err: any) {
      console.error('Error adding booking:', err);
      alert(`Lỗi: ${err.message || 'Không thể đặt phòng'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBookingStatus = async (id: string, newStatus: Booking['status']) => {
    try {
      setLoading(true);
      const { error } = await getSupabase()
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      setBookings(bookings.map(b => b.id === id ? { ...b, status: newStatus } : b));
      
      // If status is checked_in, update room status to occupied
      // If status is checked_out, update room status to cleaning
      const booking = bookings.find(b => b.id === id);
      if (booking && booking.room_id) {
        let roomStatus: Room['status'] | null = null;
        if (newStatus === 'checked_in') roomStatus = 'occupied';
        if (newStatus === 'checked_out') roomStatus = 'cleaning';
        
        if (roomStatus) {
          await getSupabase()
            .from('rooms')
            .update({ status: roomStatus })
            .eq('id', booking.room_id);
          fetchRooms();
        }
      }

      alert('Cập nhật trạng thái thành công!');
    } catch (err: any) {
      console.error('Error updating booking status:', err);
      alert(`Lỗi: ${err.message || 'Không thể cập nhật trạng thái'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    // For demo purposes, we'll just show the UI. 
    // In a real app, this would trigger Supabase Auth.
    alert('Trong ứng dụng thực tế, điều này sẽ chuyển hướng đến Supabase Auth hoặc hiển thị biểu mẫu đăng nhập.');
    // Mocking a user for preview
    setUser({ email: 'admin@luxestay.com' });
  };

  const handleLogout = async () => {
    try {
      await getSupabase().auth.signOut();
    } catch (err) {
      console.error('Logout error:', err);
    }
    setUser(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-10 rounded-3xl shadow-xl shadow-indigo-100 border border-slate-100 max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-8 shadow-lg shadow-indigo-200">
            <Bed size={40} />
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-2">LUXESTAY</h1>
          <p className="text-slate-500 mb-8 font-medium">Hệ thống Quản lý Khách sạn</p>
          
          <div className="space-y-4">
            <button 
              onClick={handleLogin}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-3"
            >
              Đăng nhập vào Dashboard
            </button>
            <p className="text-xs text-slate-400">
              Chỉ dành cho nhân viên khách sạn được ủy quyền.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                icon={TrendingUp} 
                label="Tổng Doanh Thu" 
                value={formatCurrency(45000000)} 
                trend={12} 
                color="bg-indigo-600" 
              />
              <StatCard 
                icon={CheckCircle2} 
                label="Tỷ Lệ Lấp Đầy" 
                value="78%" 
                trend={5} 
                color="bg-emerald-500" 
              />
              <StatCard 
                icon={Clock} 
                label="Đặt Phòng Hoạt Động" 
                value="24" 
                trend={-2} 
                color="bg-amber-500" 
              />
              <StatCard 
                icon={AlertCircle} 
                label="Phòng Cần Dọn" 
                value="5" 
                color="bg-rose-500" 
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6">Tổng Quan Doanh Thu</h3>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={MOCK_STATS}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6">Phòng Gần Đây</h3>
                <div className="space-y-4">
                  {rooms.slice(0, 4).map(room => (
                    <div key={room.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-white flex items-center justify-center border border-slate-200 font-bold text-indigo-600">
                          {room.room_number}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{room.type === 'single' ? 'ĐƠN' : room.type === 'double' ? 'ĐÔI' : room.type.toUpperCase()}</p>
                          <p className="text-xs text-slate-500">Tầng {room.floor}</p>
                        </div>
                      </div>
                      <span className={cn(
                        "text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider",
                        room.status === 'available' ? "bg-emerald-100 text-emerald-700" :
                        room.status === 'occupied' ? "bg-indigo-100 text-indigo-700" :
                        "bg-amber-100 text-amber-700"
                      )}>
                        {room.status === 'available' ? 'Trống' : room.status === 'occupied' ? 'Đã có khách' : room.status === 'cleaning' ? 'Đang dọn' : 'Bảo trì'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 'rooms':
        return (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Quản lý Phòng</h2>
                <p className="text-slate-500">Quản lý các phòng khách sạn và trạng thái của chúng</p>
              </div>
              <button 
                onClick={() => setIsAddRoomModalOpen(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
              >
                <Plus size={20} />
                Thêm Phòng
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Số Phòng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Loại</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Tầng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Giá</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Trạng Thái</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600 text-right">Hành Động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map(room => (
                    <tr key={room.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">{room.room_number}</td>
                      <td className="px-6 py-4 text-slate-600 capitalize">{room.type === 'single' ? 'Đơn' : room.type === 'double' ? 'Đôi' : room.type}</td>
                      <td className="px-6 py-4 text-slate-600">{room.floor}</td>
                      <td className="px-6 py-4 text-slate-900 font-medium">{formatCurrency(room.price_per_night)}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
                          room.status === 'available' ? "bg-emerald-100 text-emerald-700" :
                          room.status === 'occupied' ? "bg-indigo-100 text-indigo-700" :
                          "bg-amber-100 text-amber-700"
                        )}>
                          {room.status === 'available' ? 'Trống' : room.status === 'occupied' ? 'Đã có khách' : room.status === 'cleaning' ? 'Đang dọn' : 'Bảo trì'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-3">
                        <button 
                          onClick={() => {
                            setEditingRoom(room);
                            setIsEditRoomModalOpen(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-800 font-medium text-sm"
                        >
                          Sửa
                        </button>
                        <button 
                          onClick={() => handleDeleteRoom(room.id)}
                          className="text-rose-600 hover:text-rose-800 font-medium text-sm"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'bookings':
        return (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Đặt Phòng</h2>
                <p className="text-slate-500">Quản lý đặt phòng và nhận phòng của khách</p>
              </div>
              <button 
                onClick={() => setIsAddBookingModalOpen(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
              >
                <Plus size={20} />
                Đặt Phòng Mới
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Khách Hàng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Phòng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Nhận Phòng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Trả Phòng</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600">Trạng Thái</th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-600 text-right">Hành Động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.length > 0 ? bookings.map(booking => (
                    <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">{booking.customer_name}</p>
                        <p className="text-xs text-slate-500">{booking.customer_email}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-600">Phòng {booking.rooms?.room_number}</td>
                      <td className="px-6 py-4 text-slate-600">{booking.check_in}</td>
                      <td className="px-6 py-4 text-slate-600">{booking.check_out}</td>
                      <td className="px-6 py-4">
                        <select 
                          value={booking.status}
                          onChange={(e) => handleUpdateBookingStatus(booking.id, e.target.value as any)}
                          className={cn(
                            "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider border-none focus:ring-0 cursor-pointer",
                            booking.status === 'pending' ? "bg-amber-100 text-amber-700" :
                            booking.status === 'confirmed' ? "bg-blue-100 text-blue-700" :
                            booking.status === 'checked_in' ? "bg-emerald-100 text-emerald-700" :
                            booking.status === 'checked_out' ? "bg-slate-100 text-slate-700" :
                            booking.status === 'paid' ? "bg-purple-100 text-purple-700" :
                            "bg-rose-100 text-rose-700"
                          )}
                        >
                          <option value="pending">Đang chờ xử lý</option>
                          <option value="confirmed">Đã xác nhận</option>
                          <option value="checked_in">Đã nhận phòng</option>
                          <option value="checked_out">Đã trả phòng</option>
                          <option value="paid">Đã thanh toán</option>
                          <option value="cancelled">Đã hủy</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">Chi tiết</button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                        Không tìm thấy đặt phòng nào. Hãy bắt đầu bằng cách tạo mới!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'customers':
        return (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Khách Hàng</h2>
                <p className="text-slate-500">Xem và quản lý cơ sở dữ liệu khách hàng</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {customers.length > 0 ? customers.map(customer => (
                <div key={customer.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 font-bold text-lg">
                    {customer.full_name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{customer.full_name}</h4>
                    <p className="text-sm text-slate-500">{customer.email}</p>
                    <p className="text-xs text-slate-400 mt-1">{customer.phone || 'Không có số điện thoại'}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-full py-20 text-center text-slate-400">
                  <Users size={48} className="mx-auto mb-4 opacity-20" />
                  <p>Không tìm thấy khách hàng nào trong cơ sở dữ liệu.</p>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
            <Settings size={64} className="mb-4 opacity-20" />
            <p className="text-xl font-medium">Tính năng sắp ra mắt...</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-sans text-slate-900">
      {/* Sidebar */}
      <aside className={cn(
        "bg-white border-r border-slate-100 transition-all duration-300 flex flex-col",
        isSidebarOpen ? "w-64" : "w-20"
      )}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shrink-0">
            <Bed size={24} />
          </div>
          {isSidebarOpen && <h1 className="text-xl font-black tracking-tight text-indigo-600">LUXESTAY</h1>}
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <SidebarItem 
            icon={LayoutDashboard} 
            label={isSidebarOpen ? "Tổng quan" : ""} 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={Bed} 
            label={isSidebarOpen ? "Phòng" : ""} 
            active={activeTab === 'rooms'} 
            onClick={() => setActiveTab('rooms')} 
          />
          <SidebarItem 
            icon={CalendarCheck} 
            label={isSidebarOpen ? "Đặt phòng" : ""} 
            active={activeTab === 'bookings'} 
            onClick={() => setActiveTab('bookings')} 
          />
          <SidebarItem 
            icon={Users} 
            label={isSidebarOpen ? "Khách hàng" : ""} 
            active={activeTab === 'customers'} 
            onClick={() => setActiveTab('customers')} 
          />
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all"
          >
            <LogOut size={20} />
            {isSidebarOpen && <span className="font-medium">Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-100 px-8 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm mọi thứ..." 
                className="bg-slate-50 border-none rounded-xl pl-10 pr-4 py-2 w-64 focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-900">Quản trị viên</p>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Quản lý Khách sạn</p>
              </div>
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600">
                <UserCircle size={24} />
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </div>
      </main>

      {/* Add Room Modal */}
      <AnimatePresence>
        {isAddRoomModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddRoomModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Thêm Phòng Mới</h3>
                <button 
                  onClick={() => setIsAddRoomModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddRoom} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Số Phòng</label>
                    <input 
                      required
                      type="text" 
                      value={newRoom.room_number}
                      onChange={(e) => setNewRoom({...newRoom, room_number: e.target.value})}
                      placeholder="VD: 101"
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Tầng</label>
                    <input 
                      required
                      type="number" 
                      value={newRoom.floor}
                      onChange={(e) => setNewRoom({...newRoom, floor: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Loại Phòng</label>
                    <select 
                      value={newRoom.type}
                      onChange={(e) => setNewRoom({...newRoom, type: e.target.value as any})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="single">Đơn</option>
                      <option value="double">Đôi</option>
                      <option value="suite">Suite</option>
                      <option value="deluxe">Deluxe</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Giá (VND/Đêm)</label>
                    <input 
                      required
                      type="number" 
                      value={newRoom.price_per_night}
                      onChange={(e) => setNewRoom({...newRoom, price_per_night: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Mô Tả</label>
                  <textarea 
                    value={newRoom.description}
                    onChange={(e) => setNewRoom({...newRoom, description: e.target.value})}
                    rows={3}
                    placeholder="Thông tin thêm về phòng..."
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsAddRoomModalOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                  >
                    {loading ? 'Đang lưu...' : 'Lưu Phòng'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Room Modal */}
      <AnimatePresence>
        {isEditRoomModalOpen && editingRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsEditRoomModalOpen(false);
                setEditingRoom(null);
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Sửa Thông Tin Phòng</h3>
                <button 
                  onClick={() => {
                    setIsEditRoomModalOpen(false);
                    setEditingRoom(null);
                  }}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdateRoom} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Số Phòng</label>
                    <input 
                      required
                      type="text" 
                      value={editingRoom.room_number}
                      onChange={(e) => setEditingRoom({...editingRoom, room_number: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Tầng</label>
                    <input 
                      required
                      type="number" 
                      value={editingRoom.floor}
                      onChange={(e) => setEditingRoom({...editingRoom, floor: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Loại Phòng</label>
                    <select 
                      value={editingRoom.type}
                      onChange={(e) => setEditingRoom({...editingRoom, type: e.target.value as any})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="single">Đơn</option>
                      <option value="double">Đôi</option>
                      <option value="suite">Suite</option>
                      <option value="deluxe">Deluxe</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Giá (VND/Đêm)</label>
                    <input 
                      required
                      type="number" 
                      value={editingRoom.price_per_night}
                      onChange={(e) => setEditingRoom({...editingRoom, price_per_night: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Trạng Thái</label>
                  <select 
                    value={editingRoom.status}
                    onChange={(e) => setEditingRoom({...editingRoom, status: e.target.value as any})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="available">Trống</option>
                    <option value="occupied">Đã có khách</option>
                    <option value="cleaning">Đang dọn</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Mô Tả</label>
                  <textarea 
                    value={editingRoom.description || ''}
                    onChange={(e) => setEditingRoom({...editingRoom, description: e.target.value})}
                    rows={3}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsEditRoomModalOpen(false);
                      setEditingRoom(null);
                    }}
                    className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                  >
                    {loading ? 'Đang lưu...' : 'Cập Nhật'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Booking Modal */}
      <AnimatePresence>
        {isAddBookingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddBookingModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Đặt Phòng Mới</h3>
                <button 
                  onClick={() => setIsAddBookingModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddBooking} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Khách Hàng</label>
                  <input 
                    required
                    type="text" 
                    placeholder="Tên khách hàng"
                    value={newBooking.customer_name}
                    onChange={(e) => setNewBooking({...newBooking, customer_name: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Email</label>
                  <input 
                    required
                    type="email" 
                    placeholder="email@example.com"
                    value={newBooking.customer_email}
                    onChange={(e) => setNewBooking({...newBooking, customer_email: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Chọn Phòng</label>
                  <select 
                    required
                    value={newBooking.room_id}
                    onChange={(e) => setNewBooking({...newBooking, room_id: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Chọn phòng trống --</option>
                    {rooms.filter(r => r.status === 'available').map(room => (
                      <option key={room.id} value={room.id}>
                        Phòng {room.room_number} - {room.type} ({formatCurrency(room.price_per_night)}/đêm)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-700">Trạng Thái</label>
                  <select 
                    required
                    value={newBooking.status}
                    onChange={(e) => setNewBooking({...newBooking, status: e.target.value as any})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="pending">Đang chờ xử lý</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="checked_in">Đã nhận phòng</option>
                    <option value="checked_out">Đã trả phòng</option>
                    <option value="paid">Đã thanh toán</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Ngày Nhận</label>
                    <input 
                      required
                      type="date" 
                      value={newBooking.check_in}
                      onChange={(e) => setNewBooking({...newBooking, check_in: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-700">Ngày Trả</label>
                    <input 
                      required
                      type="date" 
                      value={newBooking.check_out}
                      onChange={(e) => setNewBooking({...newBooking, check_out: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsAddBookingModalOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                  >
                    {loading ? 'Đang xử lý...' : 'Xác Nhận Đặt'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
