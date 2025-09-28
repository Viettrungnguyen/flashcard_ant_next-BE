import { Injectable, NotFoundException } from '@nestjs/common';
import { LessonsService } from './lessons/lessons.service';

export type Card = {
  id: string;
  word: string;
  meaning: string;
  example?: string;
  media?: string;
  vi?: string;
  lang?: string;
};

export type Lesson = {
  id: string;
  title: string;
  description?: string;
  cards: Card[];
};

@Injectable()
export class AppService {
  constructor(private readonly lessonsService: LessonsService) {}

  getHello(): string {
    return 'Hello World!';
  }

  // fetch all lessons from DB
  async getFlashcards(): Promise<Lesson[]> {
    return this.lessonsService.findAll();
  }

  // fetch single lesson by id from DB
  async getLesson(id: string): Promise<Lesson> {
    const lesson = await this.lessonsService.findOne(id);
    if (!lesson) throw new NotFoundException('Lesson not found');
    return lesson;
  }
}
