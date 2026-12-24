import { Modal, StyleSheet, View, Animated } from "react-native";
import { BlurView } from "expo-blur";
import { useRef, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { ScaledSheet } from "@/utils/scaling";

import { PrimaryText } from "@/components/texts";
import { PrimaryButton } from "@/components/buttons";

import { color, FORM_MAX_WIDTH, shadow } from "@/utils/constants";
import { actionModalRadius } from "@/utils/constants/components";
import { animatedScaleValue, springAnimation } from "@/utils/animations";
import {
  modalPrimaryButtonFontSize,
  paragraphMediumFontSize,
} from "@/utils/constants/components/typography";

import { setModalActive } from "@/store/modal";

interface ActionModalProps {
  modalText: string;
  hasDecision?: boolean;
}

function ActionModal({ modalText, hasDecision }: ActionModalProps) {
  const { t } = useTranslation();

  const scaleValue = useRef(animatedScaleValue(0)).current;

  const dispatch = useDispatch();

  const [modalVisible, setModalVisible] = useState(true);
  const [blurVisible, setBlurVisible] = useState(true);

  const onConfirm = window.modalHandlers?.onConfirm || (() => {});
  const onCancel = window.modalHandlers?.onCancel || (() => {});

  const isAnswered = useRef(false);
  const isMounted = useRef(true);

  const closeModal = () => {
    // Another modal took over in the meantime, which must stay open
    if (!isMounted.current) return;

    setModalVisible(false);
    dispatch(setModalActive(false));
  };

  const handleOnConfirm = async () => {
    if (isAnswered.current) return;
    isAnswered.current = true;

    const configObject = { toValue: 0 };

    setBlurVisible(false);
    await springAnimation(scaleValue, configObject);

    // Close first, because the handler may open the next modal
    closeModal();
    onConfirm();
  };

  const handleOnCancel = async () => {
    if (isAnswered.current) return;
    isAnswered.current = true;

    const configObject = { toValue: 0, speed: 60 };

    setBlurVisible(false);
    await springAnimation(scaleValue, configObject);
    closeModal();
    onCancel();
  };

  useEffect(() => {
    const configObject = { toValue: 1 };
    springAnimation(scaleValue, configObject);

    return () => {
      isMounted.current = false;
    };
  }, []);

  return (
    <Modal transparent visible={modalVisible}>
      <View style={styles.centeredView}>
        {/* TODO: tint should be based on currently active mode/theme */}
        {blurVisible && (
          <BlurView style={styles.blurView} intensity={5} tint="light" />
        )}
        <Animated.View
          style={[styles.modalView, { transform: [{ scale: scaleValue }] }]}
        >
          <PrimaryText fontSize={paragraphMediumFontSize}>
            {modalText}
          </PrimaryText>
          <View style={styles.actionButtons}>
            {hasDecision && (
              <>
                <PrimaryButton
                  customStyles={scaledStyles.buttonStyles}
                  fontSize={modalPrimaryButtonFontSize}
                  btnColor={color.WHITE}
                  textStyle={{ color: color.BLUE }}
                  onPress={handleOnCancel}
                >
                  {t("modal.no")}
                </PrimaryButton>
                <PrimaryButton
                  customStyles={scaledStyles.buttonStyles}
                  fontSize={modalPrimaryButtonFontSize}
                  onPress={handleOnConfirm}
                >
                  {t("modal.yes")}
                </PrimaryButton>
              </>
            )}
            {!hasDecision && (
              <PrimaryButton
                customStyles={scaledStyles.buttonStyles}
                fontSize={modalPrimaryButtonFontSize}
                onPress={handleOnConfirm}
              >
                {t("modal.ok")}
              </PrimaryButton>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export { ActionModal };

const scaledStyles = ScaledSheet.create({
  buttonStyles: {
    width: "40%",
    margin: "10@ms",
  },
});

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  blurView: {
    ...StyleSheet.absoluteFill,
  },
  modalView: {
    width: "90%",
    maxWidth: FORM_MAX_WIDTH,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: actionModalRadius,
    padding: "5%",
    ...shadow,
  },
  actionButtons: {
    justifyContent: "center",
    marginTop: "10%",
    flexDirection: "row",
  },
});
