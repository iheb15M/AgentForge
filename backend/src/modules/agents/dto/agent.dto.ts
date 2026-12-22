import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export const TONES = ['Friendly', 'Professional', 'Direct', 'Enthusiastic'] as const;
export const PERSONAS = [
  'Customer Support',
  'Sales Specialist',
  'Technical Guide',
  'Onboarding Coach',
] as const;
export const LANGUAGES = ['English', 'French', 'Arabic'] as const;
export const RESPONSE_LENGTHS = ['Short', 'Balanced', 'Detailed'] as const;
export const AGENT_STATUSES = ['active', 'paused', 'pending', 'queued'] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];
export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const KNOWLEDGE_CONTENT_TYPES = ['text/markdown', 'text/plain', 'application/pdf'] as const;
export const MAX_KNOWLEDGE_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_KNOWLEDGE_FILES = 10;

function trim(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class AgentCreateDto {
  @Transform(({ value }) => trim(value))
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @Transform(({ value }) => trim(value))
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  description: string;

  @IsIn(TONES)
  tone: (typeof TONES)[number];

  @IsIn(PERSONAS)
  persona: (typeof PERSONAS)[number];

  @IsOptional()
  @IsIn(RESPONSE_LENGTHS)
  response_length?: (typeof RESPONSE_LENGTHS)[number];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(LANGUAGES, { each: true })
  languages?: (typeof LANGUAGES)[number][];

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^#[0-9A-F]{6}$/)
  theme_color: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  image_url?: string | null;
}

export class AgentUpdateDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => trim(value))
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => trim(value))
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  description?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(TONES)
  tone?: (typeof TONES)[number];

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(PERSONAS)
  persona?: (typeof PERSONAS)[number];

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(RESPONSE_LENGTHS)
  response_length?: (typeof RESPONSE_LENGTHS)[number];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(LANGUAGES, { each: true })
  languages?: (typeof LANGUAGES)[number][];

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^#[0-9A-F]{6}$/)
  theme_color?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  image_url?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(AGENT_STATUSES)
  status?: AgentStatus;
}

export class DeleteAgentDto {
  @IsString()
  @MinLength(1)
  password: string;
}

export class UploadDto {
  @IsIn(IMAGE_CONTENT_TYPES)
  content_type: (typeof IMAGE_CONTENT_TYPES)[number];
}

export class KnowledgeUploadDto {
  @IsIn(KNOWLEDGE_CONTENT_TYPES)
  content_type: (typeof KNOWLEDGE_CONTENT_TYPES)[number];
}

export class KnowledgeFileCreateDto {
  @Transform(({ value }) => trim(value))
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  filename: string;

  @IsIn(KNOWLEDGE_CONTENT_TYPES)
  content_type: (typeof KNOWLEDGE_CONTENT_TYPES)[number];

  @IsString()
  @MinLength(1)
  @MaxLength(1024)
  file_url: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_KNOWLEDGE_FILE_BYTES)
  size_bytes: number;
}
