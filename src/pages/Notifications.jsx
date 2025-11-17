import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { Card, Select, Typography, Form, Input, Checkbox, DatePicker, Button, Table, Space, message } from 'antd'
import dayjs from 'dayjs'
import {
  teacherAssignedClassrooms,
  teacherRoster,
  teacherSendNotifications,
} from '../api/client'

const { Title, Text } = Typography

export default function Notifications() {
  const [classes, setClasses] = useState([])
  const [classroomId, setClassroomId] = useState(null)
  const [children, setChildren] = useState([])
  const [selectedChildIds, setSelectedChildIds] = useState([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [scheduleAt, setScheduleAt] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadClasses = useCallback(async () => {
    try {
      const rows = await teacherAssignedClassrooms()
      setClasses(rows || [])
      if (rows?.length && !classroomId) setClassroomId(rows[0].id)
    } catch (e) {
      message.error('Không thể tải danh sách lớp')
    }
  }, [classroomId])

  const loadRoster = useCallback(async (cid) => {
    if (!cid) return
    try {
      const rows = await teacherRoster({ classroom_id: cid })
      setChildren(rows || [])
    } catch (e) {
      message.error('Không thể tải danh sách trẻ')
    }
  }, [])

  useEffect(() => {
    loadClasses()
  }, [loadClasses])

  useEffect(() => {
    setSelectedChildIds([])
    if (classroomId) loadRoster(classroomId)
  }, [classroomId, loadRoster])

  const childOptions = useMemo(() => (children || []).map(ch => ({ label: ch.full_name, value: ch.id })), [children])

  const onSend = async () => {
    if (!classroomId && selectedChildIds.length === 0) {
      message.warning('Hãy chọn lớp hoặc nhóm trẻ')
      return
    }
    if (!title.trim() || !body.trim()) {
      message.warning('Vui lòng nhập tiêu đề và nội dung')
      return
    }
    setLoading(true)
    try {
      const payload = {
        classroom_id: classroomId || null,
        child_ids: selectedChildIds,
        title: title.trim(),
        body: body.trim(),
        send_email: sendEmail,
        schedule_at: scheduleAt ? scheduleAt.toISOString() : null,
      }
      const r = await teacherSendNotifications(payload)
      message.success(`Đã gửi: ${r.notifications_created} thông báo, email xếp hàng: ${r.emails_queued}`)
      setTitle('')
      setBody('')
      setSelectedChildIds([])
      setScheduleAt(null)
    } catch (e) {
      const msgText = e?.response?.data?.message || e?.message || 'Lỗi gửi thông báo'
      message.error(msgText)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { title: 'Tên trẻ', dataIndex: 'full_name', key: 'full_name' },
    { title: 'Giới tính', dataIndex: 'gender', key: 'gender', render: (g) => (g === 1 ? 'Bé trai' : g === 2 ? 'Bé gái' : '-') },
    { title: 'Ngày sinh', dataIndex: 'birth_date', key: 'birth_date', render: (d) => d ? dayjs(d).format('DD/MM/YYYY') : '-' },
  ]

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card>
        <Title level={4}>Gửi thông báo đến phụ huynh theo lớp/nhóm</Title>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Space wrap>
            <Text strong>Lớp:</Text>
            <Select
              style={{ minWidth: 240 }}
              placeholder="Chọn lớp"
              value={classroomId}
              onChange={setClassroomId}
              options={(classes || []).map(c => ({ label: `${c.name} (${c.school_year})`, value: c.id }))}
            />
            <Text type="secondary">Chọn nhóm trẻ (để trống = toàn bộ phụ huynh lớp)</Text>
          </Space>

          <Select
            mode="multiple"
            allowClear
            style={{ width: '100%' }}
            placeholder="Chọn nhóm trẻ"
            value={selectedChildIds}
            onChange={setSelectedChildIds}
            options={childOptions}
          />

          <Form layout="vertical">
            <Form.Item label="Tiêu đề" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Form.Item>
            <Form.Item label="Nội dung" required>
              <Input.TextArea rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
            </Form.Item>
            <Form.Item>
              <Space align="center">
                <Checkbox checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)}>Gửi qua email</Checkbox>
                <Text type="secondary">Lịch gửi (tùy chọn):</Text>
                <DatePicker
                  showTime
                  value={scheduleAt}
                  onChange={(v) => setScheduleAt(v)}
                  placeholder="Chọn thời điểm gửi"
                />
              </Space>
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" onClick={onSend} loading={loading}>Gửi thông báo</Button>
                <Text type="secondary">Phạm vi: {selectedChildIds.length ? `${selectedChildIds.length} trẻ đã chọn` : classroomId ? 'Toàn bộ phụ huynh trong lớp' : 'Chưa chọn lớp/nhóm'}</Text>
              </Space>
            </Form.Item>
          </Form>
        </Space>
      </Card>

      <Card>
        <Title level={5}>Danh sách trẻ trong lớp</Title>
        <Table
          rowKey="id"
          dataSource={children}
          columns={columns}
          pagination={{ pageSize: 8 }}
        />
      </Card>
    </Space>
  )
}