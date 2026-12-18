import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function useStats() {
  const query = useQuery({
    queryKey: ['stats', 'overview'],
    queryFn: async () => {
      const [summary, habitsRes, checkInsRes] = await Promise.all([
        api.getSummaryStats(),
        api.getHabits(false),
        api.getCheckIns(),
      ]);
      return {
        summary,
        habits: habitsRes.habits,
        checkIns: checkInsRes.checkIns,
      };
    },
  });

  return {
    summary: query.data?.summary ?? null,
    habits: query.data?.habits ?? [],
    checkIns: query.data?.checkIns ?? [],
    loading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
  };
}
