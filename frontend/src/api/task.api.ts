import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type {
  CreateTaskPayload,
  Task,
  TaskAttachment,
  TaskComment,
  TaskStatus,
  UpdateTaskPayload,
} from '@/types/task.types';

export const taskApi = {
  async createTask(collaborationId: string, payload: CreateTaskPayload): Promise<Task> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Task>>(
      `/collaborations/${collaborationId}/tasks`,
      payload,
    );
    return data.data;
  },

  async listBoard(collaborationId: string): Promise<Task[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Task[]>>(`/collaborations/${collaborationId}/tasks`);
    return data.data;
  },

  async getTask(taskId: string): Promise<Task> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Task>>(`/tasks/${taskId}`);
    return data.data;
  },

  async updateTask(taskId: string, payload: UpdateTaskPayload): Promise<Task> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Task>>(`/tasks/${taskId}`, payload);
    return data.data;
  },

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Task>>(`/tasks/${taskId}/status`, { status });
    return data.data;
  },

  async deleteTask(taskId: string): Promise<void> {
    await axiosClient.delete(`/tasks/${taskId}`);
  },

  async addComment(taskId: string, text: string): Promise<TaskComment> {
    const { data } = await axiosClient.post<ApiSuccessResponse<TaskComment>>(`/tasks/${taskId}/comments`, { text });
    return data.data;
  },

  async listComments(taskId: string): Promise<TaskComment[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<TaskComment[]>>(`/tasks/${taskId}/comments`);
    return data.data;
  },

  async deleteComment(commentId: string): Promise<void> {
    await axiosClient.delete(`/task-comments/${commentId}`);
  },

  async addAttachments(taskId: string, files: File[]): Promise<TaskAttachment[]> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    const { data } = await axiosClient.post<ApiSuccessResponse<TaskAttachment[]>>(
      `/tasks/${taskId}/attachments`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },

  async listAttachments(taskId: string): Promise<TaskAttachment[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<TaskAttachment[]>>(`/tasks/${taskId}/attachments`);
    return data.data;
  },

  async deleteAttachment(attachmentId: string): Promise<void> {
    await axiosClient.delete(`/task-attachments/${attachmentId}`);
  },
};
