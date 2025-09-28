import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { QuoteLesson, QuoteDocument } from './schemas/quote.schema';

@Injectable()
export class QuotesService {
  constructor(
    @InjectModel(QuoteLesson.name) private quoteModel: Model<QuoteDocument>,
  ) {}

  async findAll(): Promise<QuoteLesson[]> {
    return this.quoteModel.find().lean().exec();
  }

  async findOne(id: string): Promise<QuoteLesson | null> {
    return this.quoteModel.findOne({ id }).lean().exec();
  }

  async createMany(lessons: Partial<QuoteLesson>[]) {
    console.log(
      'QuotesService.createMany called, lessons count:',
      lessons?.length ?? 0,
    );

    // Use bulkWrite upserts to avoid duplicate key errors and be idempotent for seeding.
    if (!lessons || lessons.length === 0) return [];

    const ops = lessons.map((l) => ({
      updateOne: {
        filter: { id: l.id },
        update: {
          $set: {
            title: l.title,
            description: l.description || '',
            exams: l.exams || [],
          },
        },
        upsert: true,
      },
    }));

    try {
      console.log('QuotesService.bulkWrite ops count:', ops.length);
      const result = await this.quoteModel.bulkWrite(ops, { ordered: false });
      console.log('QuotesService.bulkWrite result:', JSON.stringify(result));

      // Return the lessons (fresh read) for compatibility with earlier behavior
      const ids = lessons.map((l) => l.id);
      const docs = await this.quoteModel
        .find({ id: { $in: ids } })
        .lean()
        .exec();
      console.log(
        'QuotesService.createMany - found docs after write:',
        docs.length,
      );
      return docs;
    } catch (err) {
      console.error('QuotesService.createMany bulkWrite error:', err);
      throw err;
    }
  }

  async addExams(lessonId: string, exams: Partial<any>[]) {
    return this.quoteModel
      .updateOne({ id: lessonId }, { $push: { exams: { $each: exams } } })
      .exec();
  }
}
