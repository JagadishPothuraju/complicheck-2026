"""Add retrieval audit logs to existing and new databases."""
from alembic import op
import sqlalchemy as sa
revision = '0002_retrieval_logs'
down_revision = '0001_initial'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table('retrieval_logs',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('log_id', sa.String(64), nullable=False),
        sa.Column('organization_id', sa.String(64)),
        sa.Column('document_id', sa.String(64)),
        sa.Column('operation', sa.String(32), nullable=False),
        sa.Column('query_sha256', sa.String(64)),
        sa.Column('query_length', sa.Integer(), nullable=False),
        sa.Column('mode', sa.String(32), nullable=False),
        sa.Column('filters_json', sa.Text(), nullable=False),
        sa.Column('results_json', sa.Text(), nullable=False),
        sa.Column('dropped_json', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False))
    for col in ('log_id', 'organization_id', 'document_id'):
        op.create_index('ix_retrieval_logs_'+col, 'retrieval_logs', [col], unique=col=='log_id')

def downgrade():
    op.drop_table('retrieval_logs')
