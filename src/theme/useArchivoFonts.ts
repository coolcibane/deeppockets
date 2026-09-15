import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { useFonts } from 'expo-font';

// Per-weight imports: the package root requires all 18 cuts, which would ship ~2 MB of unused fonts in every update.
// Runtime loading, because SDK 57's build-time font embedding needs a dev build and this app ships through Expo Go.
export function useArchivoFonts() {
  return useFonts({ Archivo_400Regular, Archivo_500Medium, Archivo_600SemiBold });
}
