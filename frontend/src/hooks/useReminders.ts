import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

export function useReminders(enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['reminders'],
    enabled,
    queryFn: () => api.getReminders(),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.markReminderRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.markAllRemindersRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const checkDueMutation = useMutation({
    mutationFn: () => api.checkDueReminders(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: (body?: { habitId?: number | null; title?: string; message?: string }) =>
      api.sendTestReminder(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: (body: { dailyReminderTime: string; remindersEnabled: boolean }) =>
      api.updatePreferences(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const reminders = query.data?.reminders ?? [];
  const preferences = query.data?.preferences ?? null;
  const unreadCount = reminders.filter((r) => !r.isRead).length;

  return {
    reminders,
    preferences,
    unreadCount,
    loading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
    markRead: (id: number) => markReadMutation.mutateAsync(id),
    markAllRead: () => markAllReadMutation.mutateAsync(),
    checkDue: () => checkDueMutation.mutateAsync(),
    sendTest: (body?: { habitId?: number | null; title?: string; message?: string }) =>
      sendTestMutation.mutateAsync(body),
    updatePreferences: (body: {
      dailyReminderTime: string;
      remindersEnabled: boolean;
    }) => updatePreferencesMutation.mutateAsync(body),
    isBusy:
      markReadMutation.isPending ||
      markAllReadMutation.isPending ||
      checkDueMutation.isPending ||
      sendTestMutation.isPending ||
      updatePreferencesMutation.isPending,
  };
}
