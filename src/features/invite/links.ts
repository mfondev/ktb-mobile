import * as Linking from 'expo-linking';

/** Links that open KTB. In Expo Go they carry the address of the development server, so they open there as well. */
export const partnerLink = (token: string): string => Linking.createURL(`/invite/partner/${token}`);
export const workoutLink = (token: string): string => Linking.createURL(`/invite/workout/${token}`);
