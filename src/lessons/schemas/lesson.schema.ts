import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type LessonDocument = Lesson & Document;

@Schema({ _id: false })
export class Card {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  word: string;

  @Prop({ required: true })
  meaning: string;

  @Prop()
  example?: string;

  @Prop()
  media?: string;

  @Prop()
  vi?: string;

  @Prop()
  lang?: string;
}

export const CardSchema = SchemaFactory.createForClass(Card);

@Schema()
export class Lesson {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true })
  title: string;

  @Prop()
  description?: string;

  @Prop({ type: [CardSchema], default: [] })
  cards: Card[];
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);
