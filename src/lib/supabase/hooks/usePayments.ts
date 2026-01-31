export {
  usePayments,
  useUserPayments,
  useSubmitPayment,
  useApprovePayment,
  useRejectPayment,
  usePaymentStats,
} from '@/hooks/api/usePayments';

export type { PaymentRequest } from '@/hooks/api/usePayments';

export type PaymentWithDetails = {
  id: number;
  userId: number | null;
  courseId: number | null;
  amount: number | null;
  status: string | null;
  transactionId: string | null;
  senderName: string | null;
  userName: string | null;
  screenshotUrl: string | null;
  createdAt: string | null;
  courses?: { title: string } | null;
  profiles?: { full_name: string; email: string } | null;
};

export type PaymentRequestInsert = Omit<PaymentWithDetails, 'id' | 'createdAt' | 'courses' | 'profiles'>;
