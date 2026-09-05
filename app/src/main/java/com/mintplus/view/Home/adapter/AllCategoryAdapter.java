package com.mintplus.view.Home.adapter;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.CategoryList;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.utility.Utils;
import com.squareup.picasso.Picasso;

import java.util.ArrayList;

import de.hdodenhof.circleimageview.CircleImageView;

public class AllCategoryAdapter extends RecyclerView.Adapter<AllCategoryAdapter.MyViewHolder> {

    private ArrayList<CategoryList> mCategoryList = new ArrayList<>();
    private onCategoryClick mOnCategoryClick;

    public AllCategoryAdapter(ArrayList<CategoryList> mCategoryList, onCategoryClick mOnCategoryClick) {
        this.mCategoryList = mCategoryList;
        this.mOnCategoryClick = mOnCategoryClick;
    }

    @NonNull
    @Override
    public MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.category_item, parent, false);
        return new MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mCategoryList.get(position).CategoryImage)) {
            Picasso.get().load(BuildConfig.BASE_CATIMAGE_URL + mCategoryList.get(position)
                    .CategoryImage)
                    .into(holder.mCategoryLogo);
        }

        if (!Utils.isEmpty(mCategoryList.get(position).CategoryName)) {
            holder.mCategoryName.setText(mCategoryList.get(position).CategoryName);
        }
        holder.mParentLayout.setTag(position);
    }

    @Override
    public int getItemCount() {
        return mCategoryList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        private RelativeLayout mParentLayout;
        private CircleImageView mCategoryLogo;
        private AppCompatTextView mCategoryName;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mParentLayout = itemView.findViewById(R.id.parenalayout);
            mCategoryLogo = itemView.findViewById(R.id.categoryLogo);
            mCategoryName = itemView.findViewById(R.id.categoryName);
            mParentLayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            mOnCategoryClick.onCategoryClick(getAdapterPosition());
        }
    }
}
