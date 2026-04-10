export type RoomStatus = 'available' | 'occupied' | 'cleaning' | 'maintenance';
export type RoomType = 'single' | 'double' | 'suite' | 'deluxe';

export interface Room {
  id: string;
  room_number: string;
  type: RoomType;
  status: RoomStatus;
  price_per_night: number;
  floor: number;
  description?: string;
  created_at?: string;
}

export interface Booking {
  id: string;
  room_id: string;
  customer_name: string;
  customer_email: string;
  check_in: string;
  check_out: string;
  total_price: number;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'paid';
  created_at?: string;
  rooms?: Room;
}

export interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  created_at?: string;
}
