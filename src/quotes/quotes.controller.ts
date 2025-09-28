import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Query,
  Param,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Express } from 'express';
import { QuotesService } from './quotes.service';
import { QuoteLesson } from './schemas/quote.schema';

@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Get()
  getAll() {
    return this.quotesService.findAll();
  }

  @Get('seed')
  async seedQuotes() {
    console.log('QuotesController.seedQuotes called');
    const sample: Partial<QuoteLesson>[] = [
      {
        id: 'lesson1',
        title: 'Famous Quotes',
        description: 'Learn from famous quotes.',
        exams: [
          {
            id: 'exam1',
            title: 'Motivational Quotes',
            questions: [
              {
                id: 'q1',
                type: 'multiple-choice',
                text: "Who said 'The only limit to our realization of tomorrow is our doubts of today'?",
                options: {
                  a: 'Albert Einstein',
                  b: 'Franklin D. Roosevelt',
                  c: 'Winston Churchill',
                  d: 'Theodore Roosevelt',
                },
                correct: 'b',
              },
              {
                id: 'q2',
                type: 'multiple-choice',
                text: "Who said 'In the middle of every difficulty lies opportunity'?",
                options: {
                  a: 'Albert Einstein',
                  b: 'Isaac Newton',
                  c: 'Galileo Galilei',
                  d: 'Marie Curie',
                },
                correct: 'a',
              },
            ],
          },
        ],
      },
      {
        id: 'lesson2',
        title: 'Fill in the Blank Example',
        description: 'Practice filling in the blanks with the correct words.',
        exams: [
          {
            id: 'exam1',
            title: 'Drag and Drop Activity',
            questions: [
              {
                id: 'q1',
                type: 'fill-in-the-blank',
                text: '___ is a popular library for building user interfaces.',
                wordBank: ['React', 'JavaScript', 'Next.js', 'TypeScript'],
                blanks: ['React'],
              },
            ],
          },
        ],
      },
      {
        id: 'lesson3',
        title: 'Mixed Question Types',
        description: 'An exam with multiple question types.',
        exams: [
          {
            id: 'exam1',
            title: 'Mixed Questions',
            questions: [
              {
                id: 'q1',
                type: 'multiple-choice',
                text: 'What is the capital of France?',
                options: { a: 'Berlin', b: 'Madrid', c: 'Paris', d: 'Rome' },
                correct: 'c',
              },
              {
                id: 'q2',
                type: 'fill-in-the-blank',
                text: '___ is the largest planet in our solar system.',
                wordBank: ['Jupiter', 'Mars', 'Earth', 'Venus'],
                blanks: ['Jupiter'],
              },
              {
                id: 'q3',
                type: 'drag-and-drop',
                text: 'The ___ is shining and the ___ are singing.',
                wordBank: ['sun', 'birds', 'moon', 'stars'],
                blanks: ['sun', 'birds'],
              },
              {
                id: 'q4',
                type: 'text-answer',
                text: "Who wrote 'To Kill a Mockingbird'?",
                correct: 'Harper Lee',
              },
              {
                id: 'q5',
                type: 'video-audio',
                media: { type: 'video', url: 'https://www.bigbuckbunny.org/' },
                text: 'What is the main idea of the video?',
                options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
                correctAnswer: 'Option 1',
              },
              {
                id: 'q6',
                type: 'video-audio',
                media: {
                  type: 'audio',
                  url: 'http://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverwritten_Role_Playing_Game.mp3',
                },
                text: 'What is the speaker talking about?',
                options: ['Topic A', 'Topic B', 'Topic C', 'Topic D'],
                correctAnswer: 'Topic B',
              },
            ],
          },
        ],
      },
    ];

    try {
      const res = await this.quotesService.createMany(sample);
      return { created: Array.isArray(res) ? res.length : 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { error: message };
    }
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.quotesService.findOne(id);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async import(
    @UploadedFile() file: Express.Multer.File,
    @Query('mode') mode?: string,
    @Query('lessonId') lessonId?: string,
  ) {
    if (!file || !file.buffer)
      throw new BadRequestException('No file uploaded');
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook?.SheetNames?.[0];
      if (!sheetName) return { created: 0, message: 'No sheets in workbook' };
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<
        string,
        any
      >[];
      const get = (r: Record<string, any>, ...keys: string[]) => {
        for (const k of keys) {
          const v = r[k];
          if (v !== undefined && v !== null) {
            const s = String(v).trim();
            if (s !== '') return s;
          }
        }
        return '';
      };
      // Expect columns: lessonId, lessonTitle, lessonDescription, examId, questionId, question, answer (or others)
      const lessonsMap = new Map<string, any>();
      for (const r of rows) {
        const lid = get(r, 'lessonId', 'lesson_id', 'Lesson ID');
        if (!lid) continue;
        const lesson = lessonsMap.get(lid) || {
          id: lid,
          title: get(r, 'lessonTitle', 'title') || `Lesson ${lid}`,
          description: get(r, 'lessonDescription', 'description') || '',
          exams: [],
        };
        const examId =
          get(r, 'examId', 'exam_id', 'Exam ID', 'exam') ||
          `exam-${lesson.exams.length + 1}`;
        const questionId =
          get(r, 'questionId', 'question_id', 'Question ID', 'id') ||
          `${examId}-q${lesson.exams.length + 1}`;

        // detect question type
        const qType = (
          get(r, 'type', 'questionType', 'Type', 'qtype') || 'text-answer'
        ).toLowerCase();

        let question: any;

        if (
          qType === 'multiple-choice' ||
          qType === 'multiple choice' ||
          qType === 'mcq'
        ) {
          question = {
            id: questionId,
            type: 'multiple-choice',
            text: get(r, 'question', 'text') || '',
            options: {
              a: get(r, 'option_a', 'a', 'Option A') || '',
              b: get(r, 'option_b', 'b', 'Option B') || '',
              c: get(r, 'option_c', 'c', 'Option C') || '',
              d: get(r, 'option_d', 'd', 'Option D') || '',
            },
            correct: get(r, 'correct', 'answer', 'Correct') || 'a',
          };
        } else if (
          qType === 'fill-in-the-blank' ||
          qType === 'fill in the blank' ||
          qType === 'fill'
        ) {
          const wordBankRaw = get(
            r,
            'wordBank',
            'word_bank',
            'WordBank',
            'words',
          );
          const blanksRaw = get(r, 'blanks', 'blank', 'Blanks');
          const wordBank = String(wordBankRaw || '')
            .split(/\||,|;/)
            .map((s: string) => String(s).trim())
            .filter(Boolean);
          const blanks = String(blanksRaw || '')
            .split(/\||,|;/)
            .map((s: string) => String(s).trim())
            .filter(Boolean);
          question = {
            id: questionId,
            type: 'fill-in-the-blank',
            text: r.question || r.text || '',
            wordBank,
            blanks,
          };
        } else if (
          qType === 'drag-and-drop' ||
          qType === 'drag and drop' ||
          qType === 'drag'
        ) {
          const wordBankRaw = get(
            r,
            'wordBank',
            'word_bank',
            'WordBank',
            'words',
          );
          const blanksRaw = get(r, 'blanks', 'blank', 'Blanks');
          const wordBank = String(wordBankRaw || '')
            .split(/\||,|;/)
            .map((s: string) => String(s).trim())
            .filter(Boolean);
          const blanks = String(blanksRaw || '')
            .split(/\||,|;/)
            .map((s: string) => String(s).trim())
            .filter(Boolean);
          question = {
            id: questionId,
            type: 'drag-and-drop',
            text: get(r, 'question', 'text') || '',
            wordBank,
            blanks,
          };
        } else if (
          qType === 'video-audio' ||
          qType === 'video' ||
          qType === 'audio'
        ) {
          const mediaType =
            get(r, 'media_type', 'mediaType', 'Media Type', 'type_media') ||
            'video';
          const mediaUrl =
            get(r, 'media_url', 'mediaUrl', 'Media URL', 'url') || '';
          const optionsRaw = get(r, 'options', 'opts', 'Options');
          const options = String(optionsRaw || '')
            .split(/\||,|;/)
            .map((s: string) => String(s).trim())
            .filter(Boolean);
          const correctAnswer =
            get(r, 'correctAnswer', 'correct', 'answer') || '';
          question = {
            id: questionId,
            type: 'video-audio',
            media: { type: mediaType, url: mediaUrl },
            text: get(r, 'question', 'text') || '',
            options,
            correctAnswer: String(correctAnswer || ''),
          };
        } else {
          // default: text-answer
          question = {
            id: questionId,
            type: 'text-answer',
            text: get(r, 'question', 'text') || '',
            correct: get(r, 'answer', 'correct', 'payload') || '',
          };
        }

        // find or create exam
        let ex = lesson.exams.find((e: any) => e.id === examId);
        if (!ex) {
          ex = {
            id: examId,
            title: get(r, 'examTitle', 'exam') || `Exam ${examId}`,
            questions: [],
          };
          lesson.exams.push(ex);
        }
        ex.questions.push(question);
        lessonsMap.set(lid, lesson);
      }

      const lessonsArr = Array.from(
        lessonsMap.values(),
      ) as Partial<QuoteLesson>[];
      if (lessonsArr.length === 0)
        return { created: 0, message: 'No valid rows' };

      if (mode === 'append' && lessonId) {
        // append exams/questions for specific lessonId
        const target = lessonsArr.find((l) => l.id === lessonId);
        if (!target)
          return { error: `Lesson ${lessonId} not found in uploaded data` };
        const examsToAdd = target.exams || [];
        const res = await this.quotesService.addExams(
          lessonId,
          examsToAdd as any[],
        );
        return {
          appended: (res as any).modifiedCount ?? (res as any).nModified ?? 0,
        };
      }

      const res = await this.quotesService.createMany(lessonsArr);
      return { created: Array.isArray(res) ? res.length : 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { error: message };
    }
  }
}
