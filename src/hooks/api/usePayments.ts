import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface PaymentRequest {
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
}

const QUERY_KEY = ['payment-requests'];

export function usePayments() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => apiGet<PaymentRequest[]>('/api/payment-requests'),
  });
}

export function useUserPayments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...QUERY_KEY, user?.id],
    queryFn: () => apiGet<PaymentRequest[]>('/api/payment-requests'),
    enabled: !!user,
  });
}

export function useSubmitPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<PaymentRequest, 'id' | 'createdAt'>) =>
      apiPost<PaymentRequest>('/api/payment-requests', data),
    onSuccess: () => {
      toast.success('Payment submitted successfully!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to submit payment: ' + (err as Error).message);
    },
  });
}

export function useApprovePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      apiPatch<PaymentRequest>(`/api/payment-requests/${id}`, { status: 'approved' }),
    onSuccess: () => {
      toast.success('Payment approved!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to approve payment: ' + (err as Error).message);
    },
  });
}

export function useRejectPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      apiPatch<PaymentRequest>(`/api/payment-requests/${id}`, { status: 'rejected' }),
    onSuccess: () => {
      toast.success('Payment rejected!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to reject payment: ' + (err as Error).message);
    },
  });
}

export function usePaymentStats() {
  const { data: payments } = usePayments();
  
  const pending = payments?.filter((p) => p.status === 'pending').length || 0;
  const approved = payments?.filter((p) => p.status === 'approved').length || 0;
  const rejected = payments?.filter((p) => p.status === 'rejected').length || 0;
  const total = payments?.reduce((acc, p) => acc + (p.amount || 0), 0) || 0;
  
  return { pending, approved, rejected, total };
}
