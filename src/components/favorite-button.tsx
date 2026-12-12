'use client';

import { HeartFilled, HeartOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';

import { useFavorites } from '@/lib/use-favorites';

export function FavoriteButton({
  toolId,
  size = 'small',
  variant = 'text',
}: {
  toolId: string;
  size?: 'small' | 'middle';
  variant?: 'text' | 'default';
}) {
  const { isFavorite, ready, toggle } = useFavorites();
  const active = isFavorite(toolId);

  return (
    <Tooltip title={active ? '取消收藏' : '收藏'}>
      <Button
        type={variant}
        size={size}
        shape="circle"
        aria-label={active ? '取消收藏' : '收藏'}
        disabled={!ready}
        icon={active ? <HeartFilled style={{ color: '#f5222d' }} /> : <HeartOutlined />}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          toggle(toolId);
        }}
      />
    </Tooltip>
  );
}
