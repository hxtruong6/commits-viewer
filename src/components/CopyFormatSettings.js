import { useState } from "react";
import { Modal, Radio, Space, Typography, message, Button } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { useLocalStorage } from "../hooks/useLocalStorage";
import {
  STORAGE_KEYS,
  COPY_FORMAT_OPTIONS,
  DEFAULT_COPY_FORMAT,
} from "../config/constants";
import { getCopyFormatDisplayName } from "../utils/copyFormat";

const { Text } = Typography;

/**
 * Settings component for configuring copy format preferences
 */
export const CopyFormatSettings = () => {
  const [copyFormat, setCopyFormat] = useLocalStorage(
    STORAGE_KEYS.COPY_FORMAT,
    DEFAULT_COPY_FORMAT
  );
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [tempFormat, setTempFormat] = useState(copyFormat);

  const handleOpen = () => {
    setTempFormat(copyFormat);
    setIsModalVisible(true);
  };

  const handleSave = () => {
    setCopyFormat(tempFormat);
    message.success("Copy format preference saved");
    setIsModalVisible(false);
  };

  const handleCancel = () => {
    setTempFormat(copyFormat);
    setIsModalVisible(false);
  };

  return (
    <>
      <Button
        type="text"
        icon={<SettingOutlined />}
        onClick={handleOpen}
        title="Copy Format Settings"
        className="flex items-center"
      >
        Settings
      </Button>

      <Modal
        title="Copy Format Settings"
        open={isModalVisible}
        onOk={handleSave}
        onCancel={handleCancel}
        okText="Save"
        cancelText="Cancel"
        width={600}
      >
        <div className="space-y-4">
          <Text>
            Choose the default format for copying commit hashes. You can also
            override this by selecting a specific format from the dropdown menu
            when copying.
          </Text>

          <Radio.Group
            value={tempFormat}
            onChange={(e) => setTempFormat(e.target.value)}
            className="w-full"
          >
            <Space direction="vertical" size="middle" className="w-full">
              <Radio value={COPY_FORMAT_OPTIONS.FULL} className="w-full">
                <div>
                  <div className="font-medium">
                    {getCopyFormatDisplayName(COPY_FORMAT_OPTIONS.FULL)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    <code className="bg-gray-100 px-1 py-0.5 rounded">
                      git checkout production
                      <br />
                      git cherry-pick 3e47a563... e384ff178...
                    </code>
                  </div>
                </div>
              </Radio>

              <Radio
                value={COPY_FORMAT_OPTIONS.CHERRY_PICK_ONLY}
                className="w-full"
              >
                <div>
                  <div className="font-medium">
                    {getCopyFormatDisplayName(
                      COPY_FORMAT_OPTIONS.CHERRY_PICK_ONLY
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    <code className="bg-gray-100 px-1 py-0.5 rounded">
                      git cherry-pick 3e47a563... e384ff178...
                    </code>
                  </div>
                </div>
              </Radio>

              <Radio value={COPY_FORMAT_OPTIONS.HASHES_ONLY} className="w-full">
                <div>
                  <div className="font-medium">
                    {getCopyFormatDisplayName(COPY_FORMAT_OPTIONS.HASHES_ONLY)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    <code className="bg-gray-100 px-1 py-0.5 rounded">
                      3e47a563215290814abba76e6dd30ecd0250a4d8
                      e384ff178f3145bb3b5033137db99f1eec0ed488
                    </code>
                  </div>
                </div>
              </Radio>
            </Space>
          </Radio.Group>

          <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
            <Text className="text-xs text-blue-800">
              <strong>Note:</strong> This setting only affects the default copy
              format. You can always choose a different format from the dropdown
              menu when copying commits from PRs.
            </Text>
          </div>
        </div>
      </Modal>
    </>
  );
};
