import React from 'react';
import { Result } from 'antd';
import { ResultStatusType } from 'antd/es/result';

interface StatusResultProps {
  status: ResultStatusType;
  title: string;
  subTitle?: string;
  extra?: React.ReactNode;
}

const StatusResult: React.FC<StatusResultProps> = ({ status, title, subTitle, extra }) => {
  return (
    <Result
      status={status}
      title={title}
      subTitle={subTitle}
      extra={extra}
    />
  );
};

export default StatusResult;
