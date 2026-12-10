// Gift List Types

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  quantity: number;
  availableQuantity: number;
  status: 'available' | 'reserved' | 'analyzing' | 'sold';
  reservedAt?: Date;
  reservedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Purchase {
  id: string;
  productId: string;
  productName: string;
  productPrice: number;
  productImageUrl: string;
  buyerName: string;
  buyerPhone: string;
  receiptUrl: string;
  status: 'pending' | 'analyzing' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

export interface Settings {
  pixKey: string;
  qrCodeUrl: string;
  updatedAt: Date;
}

export interface Reservation {
  productId: string;
  sessionId: string;
  expiresAt: Date;
  createdAt: Date;
}
