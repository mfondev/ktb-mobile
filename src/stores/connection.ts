import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { create } from 'zustand';
import { useDev } from './dev';

/** Whether this phone has a connection, or the developer menu says that it has none. */
export const useConnection = create<{ phoneOnline: boolean }>(() => ({ phoneOnline: true }));

export const isOnline = (): boolean => useConnection.getState().phoneOnline && useDev.getState().network !== 'offline';

export function useOnline(): boolean {
  const phoneOnline = useConnection((state) => state.phoneOnline);
  const forced = useDev((state) => state.network === 'offline');
  return phoneOnline && !forced;
}

/** Follows the connection for as long as the app runs. TanStack Query fetches again when it returns. */
export function watchConnection(): () => void {
  const tell = () => onlineManager.setOnline(isOnline());
  const stops = [
    NetInfo.addEventListener(({ isConnected }) => useConnection.setState({ phoneOnline: isConnected !== false })),
    useConnection.subscribe(tell),
    useDev.subscribe(tell),
  ];
  return () => stops.forEach((stop) => stop());
}
