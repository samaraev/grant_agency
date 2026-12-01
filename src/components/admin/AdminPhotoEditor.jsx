import { useEffect } from 'react';
import FilerobotImageEditor, { TABS } from 'react-filerobot-image-editor';
import './AdminPhotoEditor.css';

const translations = {
  save: 'Сохранить',
  cancel: 'Отмена',
  adjustTab: 'Настройка',
  finetuneTab: 'Цвет',
  cropTool: 'Обрезка',
  rotateTool: 'Поворот и выравнивание',
  brightnessTool: 'Яркость',
  contrastTool: 'Контраст',
  hsvTool: 'Цвет',
  hue: 'Цветовой тон',
  saturation: 'Насыщенность',
  value: 'Экспозиция',
  warmthTool: 'Теплота',
  custom: 'Свободно',
  crop43: '4:3',
  crop32: '3:2',
};

const cropPresets = [
  { titleKey: 'crop43', ratio: 4 / 3 },
  { titleKey: 'crop32', ratio: 3 / 2 },
  { titleKey: 'custom', ratio: 'custom' },
];

export default function AdminPhotoEditor({ source, onSave, onClose, onDiscardConfirmationChange }) {
  useEffect(() => {
    const updateConfirmationState = () => {
      onDiscardConfirmationChange(document.querySelector('.SfxModal-Wrapper') !== null);
    };
    const observer = new MutationObserver(updateConfirmationState);

    updateConfirmationState();
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [onDiscardConfirmationChange]);

  return (
    <div className="admin-photo-editor__canvas">
      <FilerobotImageEditor
        source={source}
        tabsIds={[TABS.ADJUST, TABS.FINETUNE]}
        defaultTabId={TABS.ADJUST}
        Crop={{ ratio: 'custom', presetsItems: cropPresets, lockCropAreaAt: 'center-center' }}
        Rotate={{ componentType: 'slider', angle: 90 }}
        defaultSavedImageName="photo"
        defaultSavedImageType="jpeg"
        defaultSavedImageQuality={0.92}
        savingPixelRatio={1}
        previewPixelRatio={1}
        useBackendTranslations={false}
        translations={translations}
        closeAfterSave={false}
        avoidChangesNotSavedAlertOnLeave
        onSave={onSave}
        onClose={onClose}
      />
    </div>
  );
}
