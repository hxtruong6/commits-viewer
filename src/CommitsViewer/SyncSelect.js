import { useState, useRef } from "react";
import PropTypes from "prop-types";
import { Button, Divider, Input, Select, Space } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import {
  getStorageItem,
  setStorageItem,
  removeStorageItem,
  setStorageString,
} from "../utils/storage";

let index = 0;

export const SyncSelect = ({
  value,
  setValue,
  storageValueKey,
  defaultReposOptions = [],
  hideAddOption = false,
  className,
}) => {
  const storageOptionsKey = `${storageValueKey}_OPTIONS`;
  const [options, setOptions] = useState(
    getStorageItem(storageOptionsKey, defaultReposOptions)
  );

  const [name, setName] = useState("");
  const inputRef = useRef(null);

  const addItem = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setOptions((prev) => {
      const nextVal = [...prev, name || `New Item ${index++}`];
      setStorageItem(storageOptionsKey, nextVal);
      return nextVal;
    });
    setName("");
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const removeItem = (item) => {
    setOptions((prev) => {
      const nextVal = prev.filter((i) => i !== item);
      setStorageItem(storageOptionsKey, nextVal);

      if (value === item) {
        setValue(undefined);
        removeStorageItem(storageValueKey);
      }
      return nextVal;
    });
  };

  return (
    <Select
      value={value}
      onChange={(val) => {
        setValue(val);
        setStorageString(storageValueKey, val);
      }}
      popupRender={
        !hideAddOption
          ? (menu) => (
              <>
                {menu}
                <Divider style={{ margin: "8px 0" }} />
                <div className="flex gap-2 px-3 pb-3">
                  <Input
                    placeholder="Please enter item"
                    ref={inputRef}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                  <Button type="text" icon={<PlusOutlined />} onClick={addItem}>
                    Add
                  </Button>
                </div>
              </>
            )
          : undefined
      }
      // ✅ label is plain string (for clean selected value)
      options={options.map((item) => ({ label: item, value: item }))}
      // ✅ render delete icon only inside dropdown options
      optionRender={
        !hideAddOption
          ? (option) => (
              <Space className="flex justify-between w-full">
                <span>{option.label}</span>
                <DeleteOutlined
                  style={{ color: "#ffa39e" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeItem(option.value);
                  }}
                />
              </Space>
            )
          : undefined
      }
      className={className}
    />
  );
};

SyncSelect.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  setValue: PropTypes.func.isRequired,
  storageValueKey: PropTypes.string.isRequired,
  defaultReposOptions: PropTypes.array,
  hideAddOption: PropTypes.bool,
  className: PropTypes.string,
};

SyncSelect.defaultProps = {
  defaultReposOptions: [],
  hideAddOption: false,
  className: "",
};
