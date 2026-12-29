import type {
  Course,
  CourseCreateInput,
  CourseUpdateInput,
  Profile,
  ProfileUpdateInput,
} from '../types/academic';

export interface AcademicRepository {
  getOrCreateProfile(userId: string, defaultName?: string): Promise<Profile>;
  updateProfile(userId: string, input: ProfileUpdateInput): Promise<Profile>;
  listCourses(userId: string): Promise<Course[]>;
  createCourse(userId: string, input: CourseCreateInput): Promise<Course>;
  createCoursesBulk(userId: string, inputs: CourseCreateInput[]): Promise<Course[]>;
  updateCourse(courseId: string, input: CourseUpdateInput): Promise<Course>;
  updateCoursesBulk(
    updates: Array<{ id: string; input: CourseUpdateInput }>
  ): Promise<Course[]>;
  deleteCourse(courseId: string): Promise<void>;
}
