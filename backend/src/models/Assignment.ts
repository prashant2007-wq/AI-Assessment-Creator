import mongoose, { Schema, Document } from 'mongoose';

export interface IQuestion {
  text: string;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  marks: number;
}

export interface ISection {
  title: string;
  instruction: string;
  questions: IQuestion[];
}

export interface IAssignment extends Document {
  title: string;
  dueDate: Date;
  questionTypes: string[];
  sectionDistribution: {
    sectionName: string;
    questionType: string;
    questionsCount: number;
    marksPerQuestion: number;
  }[];
  difficultyBalance: 'Easy' | 'Moderate' | 'Hard' | 'Balanced';
  additionalInstructions?: string;
  uploadedFile?: {
    fileName: string;
    contentText: string;
  };
  status: 'pending' | 'generating' | 'completed' | 'failed';
  progress: number;
  progressText: string;
  generatedPaper?: {
    sections: ISection[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema<IQuestion>({
  text: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Moderate', 'Hard'], required: true },
  marks: { type: Number, required: true }
});

const SectionSchema = new Schema<ISection>({
  title: { type: String, required: true },
  instruction: { type: String, required: true },
  questions: [QuestionSchema]
});

const AssignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    dueDate: { type: Date, required: true },
    questionTypes: [{ type: String, required: true }],
    sectionDistribution: [
      {
        sectionName: { type: String, required: true },
        questionType: { type: String, required: true },
        questionsCount: { type: Number, required: true },
        marksPerQuestion: { type: Number, required: true }
      }
    ],
    difficultyBalance: { type: String, enum: ['Easy', 'Moderate', 'Hard', 'Balanced'], required: true },
    additionalInstructions: { type: String },
    uploadedFile: {
      fileName: { type: String },
      contentText: { type: String }
    },
    status: {
      type: String,
      enum: ['pending', 'generating', 'completed', 'failed'],
      default: 'pending'
    },
    progress: { type: Number, default: 0 },
    progressText: { type: String, default: 'Added to Queue' },
    generatedPaper: {
      sections: [SectionSchema]
    }
  },
  { timestamps: true }
);

export default mongoose.model<IAssignment>('Assignment', AssignmentSchema);
