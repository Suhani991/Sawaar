import {
  PortfolioMediaModel,
  type MediaAiStatus,
  type PortfolioMediaDocument,
} from '@models/portfolio-media.model';
import type {
  CreateMediaInput,
  IPortfolioMediaRepository,
  ReplaceMediaInput,
} from '@interfaces/portfolio-media-repository.interface';

export class PortfolioMediaRepository implements IPortfolioMediaRepository {
  async create(input: CreateMediaInput): Promise<PortfolioMediaDocument> {
    return PortfolioMediaModel.create(input);
  }

  async findById(id: string): Promise<PortfolioMediaDocument | null> {
    return PortfolioMediaModel.findById(id);
  }

  async listByProject(projectId: string): Promise<PortfolioMediaDocument[]> {
    return PortfolioMediaModel.find({ projectId }).sort({ order: 1 });
  }

  async countByProject(projectId: string): Promise<number> {
    return PortfolioMediaModel.countDocuments({ projectId });
  }

  async replaceById(id: string, input: ReplaceMediaInput): Promise<PortfolioMediaDocument | null> {
    return PortfolioMediaModel.findByIdAndUpdate(
      id,
      {
        $set: {
          ...input,
          // A replaced asset is a brand new upload — any prior AI analysis no
          // longer describes what's actually there. Videos aren't analyzed by
          // StyleSense (§ 10.2), so only images go back to 'pending'.
          aiAnalysisId: null,
          aiStatus: input.type === 'image' ? 'pending' : 'not_applicable',
        },
      },
      { new: true },
    );
  }

  async setOrder(id: string, order: number): Promise<void> {
    await PortfolioMediaModel.updateOne({ _id: id }, { $set: { order } });
  }

  async updateAiStatus(
    id: string,
    aiStatus: MediaAiStatus,
    aiAnalysisId: string | null,
  ): Promise<void> {
    await PortfolioMediaModel.updateOne({ _id: id }, { $set: { aiStatus, aiAnalysisId } });
  }

  async deleteById(id: string): Promise<void> {
    await PortfolioMediaModel.deleteOne({ _id: id });
  }

  async deleteByProjectId(projectId: string): Promise<void> {
    await PortfolioMediaModel.deleteMany({ projectId });
  }
}

export const portfolioMediaRepository = new PortfolioMediaRepository();
