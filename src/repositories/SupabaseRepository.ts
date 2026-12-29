import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Course,
  CourseCreateInput,
  CourseUpdateInput,
  Profile,
  ProfileUpdateInput,
} from '../types/academic';
import type { AcademicRepository } from './AcademicRepository';

export class SupabaseRepository implements AcademicRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getOrCreateProfile(userId: string, defaultName = ''): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .select('user_id, nama, nim, prodi, universitas, target_ipk, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(`Gagal memuat profil: ${error.message}`);
    }

    if (data) {
      return {
        ...data,
        target_ipk: Number(data.target_ipk ?? 3.51),
      };
    }

    const newProfile = {
      user_id: userId,
      nama: defaultName,
      nim: '',
      prodi: '',
      universitas: 'Universitas Diponegoro',
      target_ipk: 3.51,
    };

    const { data: created, error: insertError } = await this.client
      .from('profiles')
      .upsert(newProfile, { onConflict: 'user_id' })
      .select('user_id, nama, nim, prodi, universitas, target_ipk, updated_at')
      .single();

    if (insertError) {
      throw new Error(`Gagal membuat profil baru: ${insertError.message}`);
    }

    return {
      ...created,
      target_ipk: Number(created.target_ipk ?? 3.51),
    };
  }

  async updateProfile(userId: string, input: ProfileUpdateInput): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .upsert(
        {
          user_id: userId,
          nama: input.nama.trim(),
          nim: input.nim.trim(),
          prodi: input.prodi.trim(),
          universitas: input.universitas.trim() || 'Universitas Diponegoro',
          target_ipk: Number(input.target_ipk),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('user_id, nama, nim, prodi, universitas, target_ipk, updated_at')
      .single();

    if (error) {
      throw new Error(`Gagal memperbarui profil: ${error.message}`);
    }

    return {
      ...data,
      target_ipk: Number(data.target_ipk ?? 3.51),
    };
  }

  async listCourses(userId: string): Promise<Course[]> {
    const { data, error } = await this.client
      .from('courses')
      .select(
        'id, user_id, semester, kode, mata_kuliah, sks, nilai_huruf, status, created_at, updated_at'
      )
      .eq('user_id', userId)
      .order('semester', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Gagal memuat mata kuliah: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      semester: Number(row.semester),
      sks: Number(row.sks),
    }));
  }

  async createCourse(userId: string, input: CourseCreateInput): Promise<Course> {
    const { data, error } = await this.client
      .from('courses')
      .insert({
        user_id: userId,
        semester: input.semester,
        kode: input.kode,
        mata_kuliah: input.mata_kuliah,
        sks: input.sks,
        nilai_huruf: input.nilai_huruf,
        status: input.status,
      })
      .select(
        'id, user_id, semester, kode, mata_kuliah, sks, nilai_huruf, status, created_at, updated_at'
      )
      .single();

    if (error) {
      throw new Error(`Gagal menambah mata kuliah: ${error.message}`);
    }

    return {
      ...data,
      semester: Number(data.semester),
      sks: Number(data.sks),
    };
  }

  async createCoursesBulk(
    userId: string,
    inputs: CourseCreateInput[]
  ): Promise<Course[]> {
    if (inputs.length === 0) return [];

    const rows = inputs.map((input) => ({
      user_id: userId,
      semester: input.semester,
      kode: input.kode,
      mata_kuliah: input.mata_kuliah,
      sks: input.sks,
      nilai_huruf: input.nilai_huruf,
      status: input.status,
    }));

    const { data, error } = await this.client
      .from('courses')
      .insert(rows)
      .select(
        'id, user_id, semester, kode, mata_kuliah, sks, nilai_huruf, status, created_at, updated_at'
      );

    if (error) {
      throw new Error(`Gagal mengimpor mata kuliah: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      semester: Number(row.semester),
      sks: Number(row.sks),
    }));
  }

  async updateCourse(courseId: string, input: CourseUpdateInput): Promise<Course> {
    const { data, error } = await this.client
      .from('courses')
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq('id', courseId)
      .select(
        'id, user_id, semester, kode, mata_kuliah, sks, nilai_huruf, status, created_at, updated_at'
      )
      .single();

    if (error) {
      throw new Error(`Gagal memperbarui mata kuliah: ${error.message}`);
    }

    return {
      ...data,
      semester: Number(data.semester),
      sks: Number(data.sks),
    };
  }

  async updateCoursesBulk(
    updates: Array<{ id: string; input: CourseUpdateInput }>
  ): Promise<Course[]> {
    const results = await Promise.all(
      updates.map(({ id, input }) => this.updateCourse(id, input))
    );
    return results;
  }

  async deleteCourse(courseId: string): Promise<void> {
    const { error } = await this.client.from('courses').delete().eq('id', courseId);

    if (error) {
      throw new Error(`Gagal menghapus mata kuliah: ${error.message}`);
    }
  }
}
