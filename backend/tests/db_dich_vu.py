"""Mỗi dịch vụ một database riêng (viecsv_<dịch vụ>): chọn database theo schema ghi trong câu lệnh SQL.

Câu lệnh chỉ được chạm một dịch vụ. Câu không nhắc schema nào (ví dụ "select now()") chạy ở database của identity.
"""
import re

_SCHEMA = re.compile(r'\b(identity|recruitment|chat|notification|payment|review|moderation)\.[a-z_]')


def database_cua(statement):
    found = _SCHEMA.search(statement)
    return 'viecsv_' + (found.group(1) if found else 'identity')
