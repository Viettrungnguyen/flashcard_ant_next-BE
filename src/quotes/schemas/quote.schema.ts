import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type QuoteDocument = QuoteLesson & Document;

@Schema({ _id: false })
export class QuoteQuestion {
  @Prop({ required: true })
  id: string;

  @Prop()
  type?: string;

  @Prop()
  text?: string;

  // support various question payloads
  @Prop({ type: MongooseSchema.Types.Mixed })
  options?: any; // for multiple-choice: object or for video options list

  @Prop()
  correct?: string;

  @Prop({ type: [String], default: [] })
  wordBank?: string[];

  @Prop({ type: [String], default: [] })
  blanks?: string[];

  @Prop({ type: MongooseSchema.Types.Mixed })
  media?: any;

  @Prop()
  correctAnswer?: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  payload?: any;
}

export const QuoteQuestionSchema = SchemaFactory.createForClass(QuoteQuestion);

@Schema({ _id: false })
export class QuoteExam {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  title: string;

  @Prop({ type: [QuoteQuestionSchema], default: [] })
  questions: QuoteQuestion[];
}

export const QuoteExamSchema = SchemaFactory.createForClass(QuoteExam);

@Schema()
export class QuoteLesson {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true })
  title: string;

  @Prop()
  description?: string;

  @Prop({ type: [QuoteExamSchema], default: [] })
  exams: QuoteExam[];
}

export const QuoteLessonSchema = SchemaFactory.createForClass(QuoteLesson);
