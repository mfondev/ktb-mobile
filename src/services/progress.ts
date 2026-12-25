import { z } from 'zod';
import { type PhotoFile, request } from './client';
import { bodyPhotoSchema, type Measurement, measurementSchema, nothingSchema, scanSchema, type WeightEntry, weightSchema } from './schemas';

export type NewWeight = Pick<WeightEntry, 'weight_kg' | 'source' | 'note' | 'measured_at'>;
export type NewMeasurement = Omit<Measurement, 'id' | 'created_at'>;

export const getWeights = () => request('GET', '/progress/weights', z.array(weightSchema));
export const addWeight = (entry: NewWeight) => request('POST', '/progress/weights', weightSchema, { body: entry });
export const changeWeight = (id: string, entry: Omit<NewWeight, 'source'>) => request('PATCH', `/progress/weights/${id}`, weightSchema, { body: entry });
export const removeWeight = (id: string) => request('DELETE', `/progress/weights/${id}`, nothingSchema);
/** Reads a scale from a photo. Nothing is saved until the person confirms the number. */
export const scanScale = (photo: PhotoFile) => request('POST', '/progress/weights/scan', scanSchema, { photo });
export const getMeasurements = () => request('GET', '/progress/measurements', z.array(measurementSchema));
export const addMeasurement = (entry: NewMeasurement) => request('POST', '/progress/measurements', measurementSchema, { body: entry });
export const changeMeasurement = (id: string, entry: NewMeasurement) => request('PATCH', `/progress/measurements/${id}`, measurementSchema, { body: entry });
export const removeMeasurement = (id: string) => request('DELETE', `/progress/measurements/${id}`, nothingSchema);
export const getBodyPhotos = () => request('GET', '/progress/body-photos', z.array(bodyPhotoSchema));
export const noteBodyPhoto = (id: string, note: string | null) => request('PATCH', `/progress/body-photos/${id}`, nothingSchema, { body: { note } });
export const removeBodyPhoto = (id: string) => request('DELETE', `/progress/body-photos/${id}`, nothingSchema);
