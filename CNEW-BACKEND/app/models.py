import sqlalchemy as sa
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

Base = declarative_base()

class Trend(Base):
    __tablename__ = "trends"
    id = sa.Column(sa.Integer, primary_key=True, autoincrement=True)
    rank = sa.Column(sa.Integer, nullable=False)
    country = sa.Column(sa.String, nullable=False)
    category = sa.Column(sa.String, nullable=False)
    title = sa.Column(sa.String, nullable=False)
    description = sa.Column(sa.String, nullable=True)
    platform = sa.Column(sa.String, nullable=True)
    thumbnail = sa.Column(sa.String, nullable=True)
    url = sa.Column(sa.String, nullable=True)
    video_url = sa.Column(sa.String, nullable=False)
    media_type = sa.Column(sa.String, nullable=True)
    creator_name = sa.Column(sa.String, nullable=True)
    creator_handle = sa.Column(sa.String, nullable=True)
    creator_avatar = sa.Column(sa.String, nullable=True)
    views = sa.Column(sa.String, nullable=True)
    reach = sa.Column(sa.String, nullable=True)
    comments = sa.Column(sa.String, nullable=True)
    likes = sa.Column(sa.Integer, default=0)
    shares = sa.Column(sa.Integer, default=0)
    heat = sa.Column(sa.Integer, nullable=True)
    velocity = sa.Column(sa.Float, nullable=True)
    mins_ago = sa.Column(sa.Integer, nullable=True)
    tags = sa.Column(sa.String, nullable=True)  # JSON stringified list
    mirrors = sa.Column(sa.String, nullable=True)  # JSON stringified list of mirrors

class Comment(Base):
    __tablename__ = "comments"
    id = sa.Column(sa.Integer, primary_key=True, autoincrement=True)
    trend_id = sa.Column(sa.Integer, sa.ForeignKey("trends.id"), nullable=False)
    user = sa.Column(sa.String, nullable=False)
    text = sa.Column(sa.String, nullable=False)

    trend = relationship("Trend", backref="comment_objs")
