import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { loginRequest, meRequest, registerRequest } from '../api/auth.api.js';
import { useAuthStore } from '../store/authStore.js';

const useSessionMutation = (request) => {
  const navigate = useNavigate();
  const destination = useLocation().state?.from?.pathname ?? '/';
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: request,
    onSuccess: (session) => {
      setSession(session);
      navigate(destination, { replace: true });
    },
  });
};

export const useLogin = () => useSessionMutation(loginRequest);
export const useRegister = () => useSessionMutation(registerRequest);

export const useLogout = () => {
  const queryClient = useQueryClient();
  const clear = useAuthStore((s) => s.clear);
  return () => {
    clear();
    queryClient.clear();
  };
};

export const useCurrentUser = () => {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const fresh = await meRequest();
      setUser(fresh);
      return fresh;
    },
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return user;
};
