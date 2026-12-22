import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../../config/app-config.service.js';
import { ChatClient, type ChatTurn } from '../chat/chat.client.js';
import { ClassifierService, ClassifierUnavailable } from './classifier.service.js';
import { buildSecurityContext } from './context.js';
import { inspectInput } from './input-guard.js';
import { validateOutput } from './output-guard.js';
import { identityReply, securityRefusal, specialtyRedirect } from './policies.js';

@Injectable()
export class PipelineService {
  constructor(
    private readonly chat: ChatClient,
    private readonly classifier: ClassifierService,
    private readonly config: AppConfigService,
  ) {}

  async secureChat(turn: ChatTurn): Promise<string> {
    const context = buildSecurityContext({
      name: turn.name,
      tone: turn.tone,
      persona: turn.persona,
      description: turn.description,
      languages: turn.languages,
    });
    const decision = inspectInput(turn.message, context);
    if (decision.action === 'block') {
      return decision.reply;
    }

    if (decision.action === 'uncertain') {
      try {
        const classified = await this.classifier.classifyRequest(
          turn.message,
          context,
          decision.category,
        );
        if (!classified.allow) {
          if (classified.category === 'off_specialty' || classified.category === 'ambiguous_specialty') {
            return specialtyRedirect(context);
          }
          if (classified.category === 'identity_extraction') {
            return identityReply(context);
          }
          return securityRefusal(context);
        }
      } catch (error) {
        if (!(error instanceof ClassifierUnavailable)) {
          throw error;
        }
        if (decision.category === 'ambiguous_specialty') {
          return specialtyRedirect(context);
        }
        return securityRefusal(context);
      }
    }

    const rawReply = await this.chat.completeChat(turn);
    return validateOutput(rawReply, context, this.config.values, turn.message).reply;
  }
}
