create table
    dishes (
        id bigint generated always as identity primary key,
        name text not null,
        day text not null,
        meal text not null,
        type text not null,
        description text,
        image text,
        special boolean default false
    );

alter table dishes enable row level security;

create policy "Anyone can read dishes" on dishes for
select
    using (true);

grant
select
    on dishes to anon,
    authenticated;

insert into
    dishes (name, day, meal, type, special)
values
    (
        'Aloo Paratha',
        'Mon',
        'Breakfast',
        'Vegetarian',
        false
    ),
    ('Curd', 'Mon', 'Breakfast', 'Vegetarian', false),
    ('Dal', 'Mon', 'Lunch', 'Vegetarian', false),
    ('Rice', 'Mon', 'Lunch', 'Vegetarian', false),
    ('Samosa', 'Mon', 'Snacks', 'Vegetarian', false),
    (
        'Paneer Butter Masala',
        'Mon',
        'Dinner',
        'Vegetarian',
        true
    ),
    ('Poha', 'Tue', 'Breakfast', 'Vegetarian', false),
    (
        'Chicken Curry',
        'Tue',
        'Dinner',
        'Non-Vegetarian',
        false
    ),
    ('Pasta', 'Wed', 'Lunch', 'Vegetarian', false),
    ('Gulab Jamun', 'Sun', 'Dinner', 'Dessert', false);