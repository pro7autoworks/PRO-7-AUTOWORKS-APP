export type StaffRole = "ADMIN" | "MECHANIC";

export interface StaffMember {
  id: number;
  username: string;
  name: string;
  role: StaffRole;
  theme?: string;
}

export interface Vehicle {
  plateNumber: string;
  customerName: string;
  phoneNumber: string;
  vehicleModel: string;
  engineCapacity: string;
  transmissionType: string;
  vehicleYear: string;
  vinNumber: string;
  mileage?: string;
}

export interface PartsLabourItem {
  description: string;
  quantity: number;
  unitPrice: number;
  labourPrice?: number;
  isOriginal?: boolean;
  hasWarranty?: boolean;
  warrantyPeriod?: string;
  total: number;
}

export type JobsheetStatus = "Pending" | "In Progress" | "Waiting Parts" | "Completed" | "Delivered";
export type PaymentStatus = "UNPAID" | "PARTIAL PAID" | "PAID";

export interface Jobsheet {
  id?: number;
  plateNumber: string;
  status: JobsheetStatus;
  paymentStatus: PaymentStatus;
  date: string;
  mechanicName: string;
  customerName: string;
  phoneNumber: string;
  vehicleModel: string;
  engineCapacity: string;
  transmission: string;
  vehicleYear: string;
  vinNumber: string;
  mileage: number;
  vehicleCondition: string;
  dentPhotoUrl: string | null;
  checkEngineLight: "YES" | "NO";
  clusterIndicators?: string[];
  scannerPhotoUrl?: string | null;
  dueDate: string;
  dueTime?: string;
  complaints: string[];
  diagnoseResults: string[];
  partsLabour: PartsLabourItem[];
  recommendedServices: string[];
  whatsappReminder?: {
    enabled: boolean;
    serviceType: string;
    dueDate: string;
    messageTemplate: string;
    sent: boolean;
    sentAt?: string;
  };
  totalAmount: number;
  createdAt?: string;
}

export interface DashboardStats {
  totalJobsToday: number;
  totalSalesToday: number;
  unpaidJobsCount: number;
  statusCounts: {
    "Pending": number;
    "In Progress": number;
    "Waiting Parts": number;
    "Completed": number;
    "Delivered": number;
  };
}
