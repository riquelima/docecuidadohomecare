import Pocketbase from 'pocketbase';
import { resolvePocketBaseUrl } from '@/lib/testEnvironment';

const POCKETBASE_API_URL = resolvePocketBaseUrl(import.meta.env);

const pocketbaseClient = new Pocketbase(POCKETBASE_API_URL);

export default pocketbaseClient;

export { pocketbaseClient };
