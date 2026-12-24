import { Modal } from "@/models/Modal";
import { ModalContent } from "@/models/ModalContent";

import { PayloadAction, createSlice } from "@reduxjs/toolkit";

const initialState: Modal = {
  visible: false,
  modalContent: {
    modalText: "",
    onConfirm: () => {},
    onCancel: () => {},
  },
  contentId: 0,
};

const modalSlice = createSlice({
  name: "modal",
  initialState,
  reducers: {
    setModalActive: (state, action: PayloadAction<boolean>) => {
      state.visible = action.payload;
    },
    setModalContent: (state, action: PayloadAction<ModalContent>) => {
      state.modalContent = action.payload;
      state.contentId += 1;
    },
    setModal: (state, action: PayloadAction<Omit<Modal, "contentId">>) => {
      state.visible = action.payload.visible;
      state.modalContent = action.payload.modalContent;
      state.contentId += 1;
    },
  },
});

export const { setModalActive, setModalContent, setModal } = modalSlice.actions;

export default modalSlice.reducer;
