import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Card, Lesson, LessonDocument } from './schemas/lesson.schema';

@Injectable()
export class LessonsService {
  constructor(
    @InjectModel(Lesson.name) private lessonModel: Model<LessonDocument>,
  ) {}

  async findAll(): Promise<Lesson[]> {
    return this.lessonModel.find().lean().exec();
  }

  async findOne(id: string): Promise<Lesson | null> {
    return this.lessonModel.findOne({ id }).lean().exec();
  }

  async createMany(lessons: Partial<Lesson>[]) {
    return this.lessonModel.insertMany(lessons);
  }

  // append cards to an existing lesson
  async addCards(lessonId: string, cards: Partial<Card>[]) {
    return this.lessonModel
      .updateOne({ id: lessonId }, { $push: { cards: { $each: cards } } })
      .exec();
  }
}
