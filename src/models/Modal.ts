import { ModalContent } from "@/models/ModalContent";

export interface Modal {
  visible: boolean;
  modalContent: ModalContent;
  /** Changes with every new content, so that each modal gets its own component instance */
  contentId: number;
}
