import { inject, Injectable } from '@angular/core';
import { CheckIn, CheckInDetails, NewCheckIn } from '../../domain/models';
import { AuthGateway, CheckInRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

const BUCKET = 'progress-photos';
const SIGNED_URL_SECONDS = 3600;

@Injectable()
export class SupabaseCheckInRepository extends CheckInRepository {
  private readonly client = inject(SUPABASE_CLIENT);
  private readonly auth = inject(AuthGateway);

  async list(): Promise<CheckIn[]> {
    const result = await this.client
      .from('check_ins')
      .select('id, taken_on, note, photo_path')
      .order('taken_on', { ascending: false })
      .order('created_at', { ascending: false });
    throwOnError(result);
    const rows = result.data ?? [];
    if (rows.length === 0) return [];

    const signed = await this.client.storage.from(BUCKET).createSignedUrls(
      rows.map((row) => row.photo_path),
      SIGNED_URL_SECONDS,
    );
    throwOnError(signed);
    const urls = new Map((signed.data ?? []).map(({ path, signedUrl }) => [path, signedUrl]));

    return rows.map((row) => ({
      id: row.id,
      takenOn: row.taken_on,
      note: row.note,
      photoPath: row.photo_path,
      photoUrl: urls.get(row.photo_path) ?? '',
    }));
  }

  async create({ takenOn, note, photo }: NewCheckIn): Promise<void> {
    const user = this.auth.user();
    if (!user) throw new Error('Hay que ingresar para guardar la foto.');

    const photoPath = `${user.id}/${crypto.randomUUID()}.jpg`;
    const photos = this.client.storage.from(BUCKET);
    throwOnError(await photos.upload(photoPath, photo, { contentType: 'image/jpeg' }));

    const inserted = await this.client
      .from('check_ins')
      .insert({ taken_on: takenOn, note, photo_path: photoPath });
    if (!inserted.error) return;

    const stored = await this.client.from('check_ins').select('id').eq('photo_path', photoPath);
    if (stored.data?.length) return;
    if (!stored.error) await photos.remove([photoPath]);
    throwOnError(inserted);
  }

  async update(id: string, { takenOn, note }: CheckInDetails): Promise<void> {
    throwOnError(
      await this.client.from('check_ins').update({ taken_on: takenOn, note }).eq('id', id),
    );
  }

  async remove({ id, photoPath }: CheckIn): Promise<void> {
    throwOnError(await this.client.storage.from(BUCKET).remove([photoPath]));
    throwOnError(await this.client.from('check_ins').delete().eq('id', id));
  }
}
