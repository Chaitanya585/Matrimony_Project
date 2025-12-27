import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface ExerciseDBExercise {
  exerciseId: string;
  name: string;
  gifUrl: string;
  targetMuscles: string[];
  bodyParts: string[];
  equipments: string[];
  secondaryMuscles: string[];
  instructions: string[];
}

export interface ExerciseDBResponse {
  success: boolean;
  metadata?: {
    totalExercises: number;
    totalPages: number;
    currentPage: number;
    previousPage: string | null;
    nextPage: string | null;
  };
  data: ExerciseDBExercise | ExerciseDBExercise[];
}

export interface ExerciseDBListResponse {
  success: boolean;
  data: { name: string }[];
}

@Injectable({
  providedIn: 'root'
})
export class ExerciseDBService {
  private http = inject(HttpClient);
  private baseUrl = 'https://exercisedb-api-azure.vercel.app/api/v1';

  /**
   * Search exercises with fuzzy matching
   */
  searchExercises(
    query: string,
    offset: number = 0,
    limit: number = 10,
    threshold: number = 0.3
  ): Observable<ExerciseDBResponse> {
    const params = new HttpParams()
      .set('q', query)
      .set('offset', offset.toString())
      .set('limit', limit.toString())
      .set('threshold', threshold.toString());

    return this.http.get<ExerciseDBResponse>(`${this.baseUrl}/exercises/search`, { params });
  }

  /**
   * Get all exercises with optional filters
   */
  getAllExercises(
    offset: number = 0,
    limit: number = 10,
    search?: string,
    sortBy: string = 'name',
    sortOrder: 'asc' | 'desc' = 'asc'
  ): Observable<ExerciseDBResponse> {
    let params = new HttpParams()
      .set('offset', offset.toString())
      .set('limit', limit.toString())
      .set('sortBy', sortBy)
      .set('sortOrder', sortOrder);

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<ExerciseDBResponse>(`${this.baseUrl}/exercises`, { params });
  }

  /**
   * Advanced filter exercises by multiple criteria
   */
  filterExercises(filters: {
    offset?: number;
    limit?: number;
    search?: string;
    muscles?: string[];
    equipment?: string[];
    bodyParts?: string[];
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Observable<ExerciseDBResponse> {
    let params = new HttpParams()
      .set('offset', (filters.offset || 0).toString())
      .set('limit', (filters.limit || 10).toString())
      .set('sortBy', filters.sortBy || 'name')
      .set('sortOrder', filters.sortOrder || 'asc');

    if (filters.search) {
      params = params.set('search', filters.search);
    }
    if (filters.muscles?.length) {
      params = params.set('muscles', filters.muscles.join(','));
    }
    if (filters.equipment?.length) {
      params = params.set('equipment', filters.equipment.join(','));
    }
    if (filters.bodyParts?.length) {
      params = params.set('bodyParts', filters.bodyParts.join(','));
    }

    return this.http.get<ExerciseDBResponse>(`${this.baseUrl}/exercises/filter`, { params });
  }

  /**
   * Get exercise by ID
   */
  getExerciseById(exerciseId: string): Observable<ExerciseDBExercise> {
    return this.http.get<ExerciseDBResponse>(`${this.baseUrl}/exercises/${exerciseId}`)
      .pipe(map(response => response.data as ExerciseDBExercise));
  }

  /**
   * Get exercises by body part
   */
  getExercisesByBodyPart(
    bodyPartName: string,
    offset: number = 0,
    limit: number = 10
  ): Observable<ExerciseDBResponse> {
    const params = new HttpParams()
      .set('offset', offset.toString())
      .set('limit', limit.toString());

    return this.http.get<ExerciseDBResponse>(
      `${this.baseUrl}/bodyparts/${encodeURIComponent(bodyPartName)}/exercises`,
      { params }
    );
  }

  /**
   * Get exercises by equipment
   */
  getExercisesByEquipment(
    equipmentName: string,
    offset: number = 0,
    limit: number = 10
  ): Observable<ExerciseDBResponse> {
    const params = new HttpParams()
      .set('offset', offset.toString())
      .set('limit', limit.toString());

    return this.http.get<ExerciseDBResponse>(
      `${this.baseUrl}/equipments/${encodeURIComponent(equipmentName)}/exercises`,
      { params }
    );
  }

  /**
   * Get exercises by target muscle
   */
  getExercisesByMuscle(
    muscleName: string,
    offset: number = 0,
    limit: number = 10,
    includeSecondary: boolean = false
  ): Observable<ExerciseDBResponse> {
    const params = new HttpParams()
      .set('offset', offset.toString())
      .set('limit', limit.toString())
      .set('includeSecondary', includeSecondary.toString());

    return this.http.get<ExerciseDBResponse>(
      `${this.baseUrl}/muscles/${encodeURIComponent(muscleName)}/exercises`,
      { params }
    );
  }

  /**
   * Get all available muscles
   */
  getAllMuscles(): Observable<string[]> {
    return this.http.get<ExerciseDBListResponse>(`${this.baseUrl}/muscles`)
      .pipe(map(response => response.data.map(item => item.name)));
  }

  /**
   * Get all available equipment
   */
  getAllEquipment(): Observable<string[]> {
    return this.http.get<ExerciseDBListResponse>(`${this.baseUrl}/equipments`)
      .pipe(map(response => response.data.map(item => item.name)));
  }

  /**
   * Get all available body parts
   */
  getAllBodyParts(): Observable<string[]> {
    return this.http.get<ExerciseDBListResponse>(`${this.baseUrl}/bodyparts`)
      .pipe(map(response => response.data.map(item => item.name)));
  }
}
