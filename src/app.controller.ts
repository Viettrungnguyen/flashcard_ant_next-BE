import {
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AppService, Lesson } from './app.service';
import { LessonsService } from './lessons/lessons.service';
import { Card } from './lessons/schemas/lesson.schema';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly lessonsService: LessonsService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // return all lessons (flashcards)
  @Get('flashcards')
  getFlashcards() {
    return this.appService.getFlashcards();
  }

  // return single lesson by id
  @Get('flashcards/:id')
  getLesson(@Param('id') id: string) {
    return this.appService.getLesson(id);
  }

  // seed sample lessons into MongoDB
  @Get('flashcards/seed')
  async seedFlashcards() {
    const sample = [
      {
        id: 'lesson-1',
        title: 'Basic Words',
        description: 'Common basic English words',
        cards: [
          {
            id: 'c1',
            word: 'apple',
            meaning: 'A round fruit with red or green skin',
            example: 'I ate an apple for breakfast.',
            vi: 'táo',
            lang: 'en',
          },
          {
            id: 'c2',
            word: 'book',
            meaning: 'A set of printed pages bound together',
            example: 'She read a book last night.',
            vi: 'sách',
            lang: 'en',
          },
        ],
      },
      {
        id: 'lesson-2',
        title: 'Phrases',
        description: 'Useful everyday phrases',
        cards: [
          {
            id: 'c3',
            word: 'Good morning',
            meaning: 'A greeting used in the morning',
            example: 'Good morning! How are you?',
            vi: 'chào buổi sáng',
            lang: 'en',
          },
        ],
      },
      {
        id: 'lesson-3',
        title: 'Travel',
        description: 'Common travel words and phrases',
        cards: [
          {
            id: 'c4',
            word: 'ticket',
            meaning: 'A pass or voucher to travel',
            example: 'I bought a train ticket.',
            vi: 'vé',
            lang: 'en',
          },
          {
            id: 'c5',
            word: 'luggage',
            meaning: 'Bags and suitcases for travel',
            example: 'Please check your luggage.',
            vi: 'hành lý',
            lang: 'en',
          },
        ],
      },
    ];

    try {
      const res = await this.lessonsService.createMany(sample);
      return { created: Array.isArray(res) ? res.length : 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { error: message };
    }
  }

  // seed lessons into MongoDB (separate endpoint)
  @Get('lessons/seed')
  async seedLessons() {
    const lessons = [
      {
        id: 'lesson-1',
        title: 'Basic Words',
        description: 'Common basic English words',
        cards: [
          {
            id: 'c1',
            word: 'apple',
            meaning: 'A round fruit with red or green skin',
            example: 'I ate an apple for breakfast.',
            vi: 'táo',
            lang: 'en',
          },
          {
            id: 'c2',
            word: 'book',
            meaning: 'A set of printed pages bound together',
            example: 'She read a book last night.',
            vi: 'sách',
            lang: 'en',
          },
        ],
      },
      {
        id: 'lesson-2',
        title: 'Phrases',
        description: 'Useful everyday phrases',
        cards: [
          {
            id: 'c3',
            word: 'Good morning',
            meaning: 'A greeting used in the morning',
            example: 'Good morning! How are you?',
            vi: 'chào buổi sáng',
            lang: 'en',
          },
        ],
      },
      {
        id: 'lesson-3',
        title: 'Travel',
        description: 'Common travel words and phrases',
        cards: [
          {
            id: 'c4',
            word: 'ticket',
            meaning: 'A pass or voucher to travel',
            example: 'I bought a train ticket.',
            vi: 'vé',
            lang: 'en',
          },
          {
            id: 'c5',
            word: 'luggage',
            meaning: 'Bags and suitcases for travel',
            example: 'Please check your luggage.',
            vi: 'hành lý',
            lang: 'en',
          },
        ],
      },
    ];

    try {
      const res = await this.lessonsService.createMany(lessons);
      return { created: Array.isArray(res) ? res.length : 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { error: message };
    }
  }

  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
  // import flashcards from an Excel file
  @Post('flashcards/import')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() as any }))
  async importFlashcards(
    @UploadedFile() file: any,
    @Query('mode') mode?: string,
    @Query('lessonId') lessonId?: string,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('No file uploaded');
    }

    // log received file info for debugging
    try {
      console.log('Import endpoint called - file info:', {
        originalname: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      });
    } catch {
      // ignore logging errors
    }

    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook?.SheetNames?.[0];
      if (!sheetName) return { created: 0, message: 'No sheets in workbook' };
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as any[];

      console.log('Parsed rows from uploaded file:', { count: rows.length });
      if (rows.length > 0) console.log('Sample row:', rows[0]);

      // Expect columns: lessonId, lessonTitle, lessonDescription, cardId, word, meaning, example, vi, lang
      const lessonsMap = new Map<string, any>();
      for (const r of rows) {
        const lessonId = String(
          r.lessonId || r.lesson_id || r['Lesson ID'] || r['lessonId'] || '',
        ).trim();
        if (!lessonId) continue;
        const lesson = lessonsMap.get(lessonId) || {
          id: lessonId,
          title:
            r.lessonTitle ||
            r.title ||
            r['Lesson Title'] ||
            `Lesson ${lessonId}`,
          description:
            r.lessonDescription ||
            r.description ||
            r['Lesson Description'] ||
            '',
          cards: [],
        };

        const cardId =
          String(r.cardId || r.card_id || r['Card ID'] || r.id || '').trim() ||
          `${lessonId}-${lesson.cards.length + 1}`;
        const card = {
          id: cardId,
          word: r.word || r['Word'] || '',
          meaning: r.meaning || r['Meaning'] || '',
          example: r.example || r['Example'] || '',
          vi: r.vi || r['VI'] || '',
          lang: r.lang || r['Lang'] || '',
        };
        lesson.cards.push(card);
        lessonsMap.set(lessonId, lesson);
      }

      const lessonsArr = Array.from(lessonsMap.values()) as Partial<Lesson>[];
      console.log('Prepared lessons to insert:', {
        count: lessonsArr.length,
        ids: lessonsArr.map((l) => l.id),
      });
      if (lessonsArr.length === 0) {
        return { created: 0, message: 'No valid rows found' };
      }

      // support append mode: if query ?mode=append&lessonId=lesson-1 is provided,
      // append cards to that lesson
      const appendMode = mode === 'append';
      const appendLessonId = lessonId;
      if (appendMode && appendLessonId) {
        // find the lesson in lessonsArr matching appendLessonId
        const target = lessonsArr.find((l) => l.id === appendLessonId);
        if (!target) {
          return {
            error: `Lesson ${appendLessonId} not found in uploaded data`,
          };
        }
        const cardsToAdd = (target.cards || []) as Partial<Card>[];
        console.log('Append mode: adding cards to lesson', {
          lessonId: appendLessonId,
          count: cardsToAdd.length,
        });
        const res = await this.lessonsService.addCards(
          appendLessonId,
          cardsToAdd,
        );
        const modified =
          (res as any)?.modifiedCount ?? (res as any)?.nModified ?? 0;
        return { appended: modified };
      }

      const res = await this.lessonsService.createMany(lessonsArr);
      console.log('Lessons inserted result:', {
        created: Array.isArray(res) ? res.length : 0,
      });
      return { created: Array.isArray(res) ? res.length : 0 };
    } catch (err) {
      console.error('Import failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      return { error: message };
    }
  }
  /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
}
